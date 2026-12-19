import { auth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchMutation, fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { NOT_FOUND } from "@/convex/lib/auth";
import { isAttendance, isBillableAttendance } from "@/convex/lib/attendance";
import type { Tariff } from "@/lib/pricing";
import { readPractitionerProfile } from "../_lib/practitioner-profile";
import { generateInvoiceHtml, seanceRate, type InvoiceData, type InvoiceSeance } from "./invoice-template";

const MAX_SEANCES = 100;
const MAX_FIELD_LENGTH = 200;
const CONVEX_ID_PATTERN = /^[a-z0-9]{1,64}$/;

/** Facture d'un patient pour un mois (1 à 12) ; `issue` : attribuer le numéro (téléchargement, envoi). */
type InvoiceRequest = {
    data: InvoiceData;
    patientId: Id<"patients">;
    year: number;
    month: number;
    issue: boolean;
};

function isShortString(value: unknown): value is string {
    return typeof value === "string" && value.length > 0 && value.length <= MAX_FIELD_LENGTH;
}

function parseInvoiceRequest(body: unknown): InvoiceRequest | null {
    if (!body || typeof body !== "object") return null;
    const { firstName, lastName, seances, patientId, year, month, issue } = body as Record<string, unknown>;
    if (!isShortString(firstName) || !isShortString(lastName)) return null;
    if (typeof patientId !== "string" || !CONVEX_ID_PATTERN.test(patientId)) return null;
    if (typeof year !== "number" || !Number.isInteger(year) || year < 2000 || year > 9999) return null;
    if (typeof month !== "number" || !Number.isInteger(month) || month < 1 || month > 12) return null;
    if (typeof issue !== "boolean") return null;
    if (!Array.isArray(seances) || seances.length === 0 || seances.length > MAX_SEANCES) return null;

    const parsed: InvoiceSeance[] = [];
    for (const seance of seances) {
        if (!seance || typeof seance !== "object") return null;
        const { date, type, duration, isNew, attendance } = seance as Record<string, unknown>;
        // Type libre (étape F2.4) : un type sans tarif est refusé plus loin en 422 (« Tarif manquant »).
        if (!isShortString(date) || !isShortString(type)) return null;
        if (typeof duration !== "number" || !Number.isInteger(duration) || duration <= 0) return null;
        if (attendance !== undefined && !isAttendance(attendance)) return null;
        parsed.push({ date, type, duration, isNew: isNew === true, attendance });
    }

    const [first, ...rest] = parsed;
    if (!first) return null;
    // La période imprimée vient de la première séance : elle doit être le mois du numéro.
    if (!first.date.startsWith(`${year}-${String(month).padStart(2, "0")}-`)) return null;

    return {
        data: { firstName, lastName, seances: [first, ...rest] },
        patientId: patientId as Id<"patients">,
        year,
        month,
        issue,
    };
}

export async function POST(request: NextRequest) {
    const { userId, getToken } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
    }

    try {
        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
        }

        const invoiceRequest = parseInvoiceRequest(body);
        if (!invoiceRequest) {
            return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
        }
        const { data } = invoiceRequest;

        // Étape F1.2 : une séance annulée n'est jamais facturée (même règle que get_monthly_billing).
        if (data.seances.some((seance) => !isBillableAttendance(seance.attendance, true))) {
            return NextResponse.json({ error: "Une séance annulée ne peut pas être facturée" }, { status: 422 });
        }

        // L'identité du praticien vient de son profil, lu avec le jeton de l'utilisateur connecté.
        const token = await getToken({ template: "convex" });
        if (!token) {
            return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
        }
        let practitioner: Awaited<ReturnType<typeof readPractitionerProfile>>;
        try {
            practitioner = await readPractitionerProfile(token);
        } catch (error) {
            console.error("generate-invoice: lecture du profil praticien échouée", error instanceof Error ? error.name : "unknown");
            return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
        }
        if ("response" in practitioner) {
            return practitioner.response;
        }
        // Absences non excusées : facturées seulement si le praticien l'a choisi dans ses paramètres.
        if (data.seances.some((seance) => !isBillableAttendance(seance.attendance, practitioner.profile.billMissedSeances))) {
            return NextResponse.json(
                { error: "Les absences non excusées ne sont pas facturées : activez-les dans les paramètres" },
                { status: 422 },
            );
        }

        // Étape F2.2 : les prix viennent des tarifs du compte, lus avec l'identité de l'utilisateur
        // connecté (mêmes lignes que get_monthly_billing) : jamais du corps de la requête.
        let tariffs: Tariff[];
        try {
            tariffs = await fetchQuery(api.tariffs.for_pricing, {}, { token });
        } catch (error) {
            console.error("generate-invoice: lecture des tarifs échouée", error instanceof Error ? error.name : "unknown");
            return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
        }
        const untariffed = data.seances.filter((seance) => seanceRate(seance, tariffs) === null);
        if (untariffed.length > 0) {
            return NextResponse.json(
                { error: `Tarif manquant pour : ${untariffed.map((s) => `${s.date} (${s.type}, ${s.duration} min)`).join(", ")}` },
                { status: 422 },
            );
        }

        // Étape F1.4 : le responsable légal (payeur) est lu côté serveur, avec l'identité de
        // l'utilisateur connecté ; get_by_id lève une ConvexError si le patient n'est pas le sien.
        try {
            const patient = await fetchQuery(api.patients.get_by_id, { id: invoiceRequest.patientId }, { token });
            if (patient.guardian) {
                data.payer = { name: patient.guardian.name, relation: patient.guardian.relation };
            }
        } catch (error) {
            if (error instanceof ConvexError) {
                return NextResponse.json({ error: NOT_FOUND.patients }, { status: 404 });
            }
            console.error("generate-invoice: lecture du patient échouée", error instanceof Error ? error.name : "unknown");
            return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
        }

        // L'aperçu n'attribue aucun numéro ; le téléchargement et l'envoi l'attribuent (ou relisent
        // celui déjà attribué pour ce patient et ce mois) avec l'identité de l'utilisateur connecté.
        let invoiceNumber: string | null = null;
        if (invoiceRequest.issue) {
            try {
                invoiceNumber = await fetchMutation(
                    api.invoices.issue,
                    { patientId: invoiceRequest.patientId, year: invoiceRequest.year, month: invoiceRequest.month },
                    { token },
                );
            } catch (error) {
                // Patient absent ou d'un autre compte (getOwned) : 404.
                if (error instanceof ConvexError && error.data === NOT_FOUND.patients) {
                    return NextResponse.json({ error: NOT_FOUND.patients }, { status: 404 });
                }
                // Autre ConvexError (année, mois, identité) : son message est un texte fixe du code Convex.
                console.error(
                    "generate-invoice: attribution du numéro échouée",
                    error instanceof ConvexError && typeof error.data === "string" ? error.data : error instanceof Error ? error.name : "unknown",
                );
                return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
            }
        }

        const html = generateInvoiceHtml(data, practitioner.profile, invoiceNumber, tariffs);

        return NextResponse.json({ html });
    } catch (error) {
        // Ne pas logger le contenu de la facture : seulement le type d'erreur.
        console.error("generate-invoice: échec", error instanceof Error ? error.name : "unknown");
        return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
    }
}
