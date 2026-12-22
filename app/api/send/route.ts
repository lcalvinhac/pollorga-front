import { EmailTemplate } from "./email-template";
import { ReminderEmailTemplate } from "./reminder-email-template";
import { Resend } from "resend";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { billingSender } from "@/lib/practitioner";
import { formatEuros } from "@/lib/billing";
import { formatMonth } from "@/lib/utils";
import { invoiceRecipient } from "@/convex/lib/invoiceRecipient";
import { NOT_FOUND } from "@/convex/lib/auth";
import { readPractitionerProfile, type PractitionerProfile } from "../_lib/practitioner-profile";

const resend = new Resend(process.env.RESEND_API_KEY);

/** Taille max du PDF encodé en base64 (~7,5 Mo de PDF). */
const MAX_PDF_BASE64_LENGTH = 10 * 1024 * 1024;
const MAX_MESSAGE_LENGTH = 5000;
/** Nom du mois produit par `formatMonth` (ex. "Janvier"). */
const MONTH_PATTERN = /^[\p{L}][\p{L} -]{0,29}$/u;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
/** Un PDF commence par "%PDF", soit "JVBER" en base64. */
const PDF_BASE64_PREFIX = "JVBER";
const CONVEX_ID_PATTERN = /^[a-z0-9]{1,64}$/;

type InvoiceBody = {
  mode: "invoice";
  patientId: Id<"patients">;
  date: string;
  message: string;
  pdfContent: string;
};

/**
 * Relance d'impayé (étape F3.2) : seul l'id de la facture vient du client. Montant, numéro et mois
 * sont lus côté serveur avec le jeton de l'utilisateur (api.invoices.reminder_details), le
 * destinataire via patients.get_by_id (invoiceRecipient).
 */
type ReminderBody = {
  mode: "reminder";
  invoiceId: Id<"invoices">;
};

type SendBody = InvoiceBody | ReminderBody;

function parseBody(body: unknown): SendBody | null {
  if (typeof body !== "object" || body === null) return null;
  const { mode, invoiceId, patientId, date, message, pdfContent } = body as Record<string, unknown>;

  if (mode === "reminder") {
    if (typeof invoiceId !== "string" || !CONVEX_ID_PATTERN.test(invoiceId)) return null;
    return { mode, invoiceId: invoiceId as Id<"invoices"> };
  }
  // Sans `mode` : envoi de la facture, comme avant l'étape F3.2.
  if (mode !== undefined && mode !== "invoice") return null;

  if (typeof patientId !== "string" || !CONVEX_ID_PATTERN.test(patientId)) return null;
  if (typeof date !== "string" || !MONTH_PATTERN.test(date)) return null;
  if (message !== undefined && (typeof message !== "string" || message.length > MAX_MESSAGE_LENGTH)) return null;
  if (
    typeof pdfContent !== "string" ||
    pdfContent.length > MAX_PDF_BASE64_LENGTH ||
    !pdfContent.startsWith(PDF_BASE64_PREFIX) ||
    !BASE64_PATTERN.test(pdfContent)
  ) {
    return null;
  }

  return {
    mode: "invoice",
    patientId: patientId as Id<"patients">,
    date,
    message: message ?? "",
    pdfContent,
  };
}

export async function POST(req: NextRequest) {
  const { userId, getToken } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const body = parseBody(rawBody);
  if (!body) {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }

  // Jeton Convex de l'utilisateur connecté : sert à lire son profil, la facture (relance), le patient,
  // et à enregistrer la relance.
  let token: string | null;
  try {
    token = await getToken({ template: "convex" });
  } catch (error) {
    console.error("Lecture du jeton Convex échouée", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
  if (!token) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  // L'expéditeur, la signature et l'adresse de réponse viennent du profil du praticien connecté.
  let practitioner: PractitionerProfile;
  try {
    const result = await readPractitionerProfile(token);
    if ("response" in result) {
      return result.response;
    }
    practitioner = result.profile;
  } catch (error) {
    console.error("Lecture du profil praticien échouée", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }

  // Relance : montant, numéro et mois lus par invoices.reminder_details avec l'identité de l'utilisateur.
  // ConvexError « Facture introuvable » (getOwned : absente ou d'un autre compte) -> 404 ;
  // « Non autorisé » (requireUserId) -> 401 ; rien à relancer ou tarif manquant -> 422.
  let reminder: { number: string; year: number; month: number; amountDue: number } | null = null;
  let patientId: Id<"patients">;
  if (body.mode === "reminder") {
    try {
      const details = await fetchQuery(api.invoices.reminder_details, { id: body.invoiceId }, { token });
      reminder = details;
      patientId = details.patientId;
    } catch (error) {
      if (error instanceof ConvexError) {
        if (typeof error.data === "string") {
          const status = error.data === NOT_FOUND.invoices ? 404 : error.data === "Non autorisé" ? 401 : 422;
          return NextResponse.json({ error: error.data }, { status });
        }
      }
      console.error("Lecture de la facture échouée", error instanceof Error ? error.name : "unknown");
      return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
    }
  } else {
    patientId = body.patientId;
  }

  // Le destinataire est lu côté serveur, avec l'identité de l'utilisateur (jamais une adresse
  // envoyée par le client) : patients.get_by_id lève une erreur si le patient n'existe pas ou
  // appartient à un autre compte. Étape F1.4 : le responsable légal s'il a un e-mail, sinon le patient.
  let email: string | null;
  try {
    const patient = await fetchQuery(api.patients.get_by_id, { id: patientId }, { token });
    email = invoiceRecipient(patient)?.email ?? null;
  } catch (error) {
    // ConvexError : patient absent ou d'un autre compte (getOwned). Toute autre erreur
    // (réseau, Convex, validateur) n'est pas un 404 : on ne logge que son type.
    if (error instanceof ConvexError) {
      return NextResponse.json({ error: "Patient introuvable" }, { status: 404 });
    }
    console.error("Lecture du patient échouée", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
  if (email === null) {
    return NextResponse.json({ error: "Adresse e-mail du destinataire invalide" }, { status: 422 });
  }

  if (reminder) {
    return sendReminder(body as ReminderBody, reminder, email, practitioner, token);
  }
  const invoice = body as InvoiceBody;

  // `formatMonth` renvoie le mois avec une majuscule ("Décembre") ; en milieu de phrase, il s'écrit en minuscules.
  const month = invoice.date.toLocaleLowerCase("fr-FR");

  try {
    const { data, error } = await resend.emails.send({
      from: billingSender(practitioner.name),
      replyTo: practitioner.contactEmail,
      to: [email],
      subject: `Votre facture de ${month}`,
      react: EmailTemplate({
        date: month,
        message: invoice.message,
        practitionerName: practitioner.name,
        profession: practitioner.profession,
      }),
      attachments: [
        {
          filename: `facture_${invoice.date}.pdf`,
          content: invoice.pdfContent,
        },
      ],
    });
    if (error || !data) {
      console.error("Envoi de la facture échoué (Resend)", error?.name);
      return NextResponse.json({ error: "L'envoi de l'email a échoué" }, { status: 502 });
    }
    return NextResponse.json({ id: data.id });
  } catch (error) {
    console.error("Envoi de la facture échoué", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "L'envoi de l'email a échoué" }, { status: 500 });
  }
}

/**
 * Envoie la relance (étape F3.2) puis enregistre sa date sur la facture (« Relancé le … »).
 * Hors signature du praticien, le message ne contient que le montant, le numéro et le mois : rien
 * sur les séances ni les soins.
 * Une relance ne change jamais l'état « facturé » ni « payé » des séances.
 */
async function sendReminder(
  body: ReminderBody,
  reminder: { number: string; year: number; month: number; amountDue: number },
  email: string,
  practitioner: PractitionerProfile,
  token: string,
) {
  const monthKey = `${reminder.year}-${String(reminder.month).padStart(2, "0")}`;
  const month = `${formatMonth(monthKey).toLocaleLowerCase("fr-FR")} ${reminder.year}`;

  try {
    const { data, error } = await resend.emails.send({
      from: billingSender(practitioner.name),
      replyTo: practitioner.contactEmail,
      to: [email],
      subject: `Rappel : facture ${reminder.number}`,
      react: ReminderEmailTemplate({
        month,
        invoiceNumber: reminder.number,
        amount: formatEuros(reminder.amountDue),
        practitionerName: practitioner.name,
        profession: practitioner.profession,
      }),
    });
    if (error || !data) {
      console.error("Envoi de la relance échoué (Resend)", error?.name ?? "no_data");
      return NextResponse.json({ error: "L'envoi de l'email a échoué" }, { status: 502 });
    }
  } catch (error) {
    console.error("Envoi de la relance échoué", error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "L'envoi de l'email a échoué" }, { status: 500 });
  }

  // L'e-mail est parti : un échec ici ne doit pas faire renvoyer la relance, d'où le 200.
  try {
    const lastReminderAt = await fetchMutation(api.invoices.mark_reminded, { id: body.invoiceId }, { token });
    return NextResponse.json({ lastReminderAt });
  } catch (error) {
    // L'id de facture (opaque, sans donnée de santé) permet de corriger « Relancé le » à la main.
    console.error("Enregistrement de la relance échoué", {
      invoiceId: body.invoiceId,
      error: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.json({ lastReminderAt: null });
  }
}
