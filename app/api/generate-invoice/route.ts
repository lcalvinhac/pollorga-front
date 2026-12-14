import { auth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isSeanceType } from "@/convex/lib/seanceType";
import { readPractitionerProfile } from "../_lib/practitioner-profile";
import { generateInvoiceHtml, seanceRate, type InvoiceData, type InvoiceSeance } from "./invoice-template";

const MAX_SEANCES = 100;
const MAX_FIELD_LENGTH = 200;

function isShortString(value: unknown): value is string {
    return typeof value === "string" && value.length > 0 && value.length <= MAX_FIELD_LENGTH;
}

function parseInvoiceData(body: unknown): InvoiceData | null {
    if (!body || typeof body !== "object") return null;
    const { firstName, lastName, seances } = body as Record<string, unknown>;
    if (!isShortString(firstName) || !isShortString(lastName)) return null;
    if (!Array.isArray(seances) || seances.length === 0 || seances.length > MAX_SEANCES) return null;

    const parsed: InvoiceSeance[] = [];
    for (const seance of seances) {
        if (!seance || typeof seance !== "object") return null;
        const { date, type, duration, isNew } = seance as Record<string, unknown>;
        if (!isShortString(date) || !isSeanceType(type)) return null;
        if (typeof duration !== "number" || !Number.isInteger(duration) || duration <= 0) return null;
        parsed.push({ date, type, duration, isNew: isNew === true });
    }

    const [first, ...rest] = parsed;
    if (!first) return null;

    return { firstName, lastName, seances: [first, ...rest] };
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

        const data = parseInvoiceData(body);
        if (!data) {
            return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
        }

        const untariffed = data.seances.filter((seance) => seanceRate(seance) === null);
        if (untariffed.length > 0) {
            return NextResponse.json(
                { error: `Aucun tarif pour : ${untariffed.map((s) => `${s.date} (${s.type}, ${s.duration} min)`).join(", ")}` },
                { status: 422 },
            );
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

        const html = generateInvoiceHtml(data, practitioner.profile);

        return NextResponse.json({ html });
    } catch (error) {
        // Ne pas logger le contenu de la facture : seulement le type d'erreur.
        console.error("generate-invoice: échec", error instanceof Error ? error.name : "unknown");
        return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
    }
}
