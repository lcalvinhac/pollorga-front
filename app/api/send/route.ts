import { EmailTemplate } from "./email-template";
import { Resend } from "resend";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { billingSender } from "@/lib/practitioner";
import { invoiceRecipient } from "@/convex/lib/invoiceRecipient";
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

type SendBody = {
  patientId: Id<"patients">;
  date: string;
  message: string;
  pdfContent: string;
};

function parseBody(body: unknown): SendBody | null {
  if (typeof body !== "object" || body === null) return null;
  const { patientId, date, message, pdfContent } = body as Record<string, unknown>;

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

  // Jeton Convex de l'utilisateur connecté : sert à lire son profil puis le patient.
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

  // Le destinataire est lu côté serveur, avec l'identité de l'utilisateur (jamais une adresse
  // envoyée par le client) : patients.get_by_id lève une erreur si le patient n'existe pas ou
  // appartient à un autre compte. Étape F1.4 : le responsable légal s'il a un e-mail, sinon le patient.
  let email: string | null;
  try {
    const patient = await fetchQuery(api.patients.get_by_id, { id: body.patientId }, { token });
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

  // `formatMonth` renvoie le mois avec une majuscule ("Décembre") ; en milieu de phrase, il s'écrit en minuscules.
  const month = body.date.toLocaleLowerCase("fr-FR");

  try {
    const { data, error } = await resend.emails.send({
      from: billingSender(practitioner.name),
      replyTo: practitioner.contactEmail,
      to: [email],
      subject: `Votre facture de ${month}`,
      react: EmailTemplate({
        date: month,
        message: body.message,
        practitionerName: practitioner.name,
        profession: practitioner.profession,
      }),
      attachments: [
        {
          filename: `facture_${body.date}.pdf`,
          content: body.pdfContent,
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
