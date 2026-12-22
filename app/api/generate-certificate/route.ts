import { auth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { NOT_FOUND } from "@/convex/lib/auth";
import { isValidDate } from "@/lib/time";
import { formatDateToFrLocale } from "@/lib/utils";
import { readPractitionerProfile } from "../_lib/practitioner-profile";
import { generateCertificateHtml } from "../generate-invoice/certificate-template";

const CONVEX_ID_PATTERN = /^[a-z0-9]{1,64}$/;

/** Attestation de paiement d'un patient pour une année ; `today` : jour local du client. */
type CertificateRequest = {
    patientId: Id<"patients">;
    year: number;
    today: string;
};

function parseCertificateRequest(body: unknown): CertificateRequest | null {
    if (!body || typeof body !== "object") return null;
    const { patientId, year, today } = body as Record<string, unknown>;
    if (typeof patientId !== "string" || !CONVEX_ID_PATTERN.test(patientId)) return null;
    if (typeof year !== "number" || !Number.isInteger(year) || year < 2000 || year > 9999) return null;
    if (typeof today !== "string" || !isValidDate(today)) return null;
    return { patientId: patientId as Id<"patients">, year, today };
}

/**
 * Attestation de paiement annuelle (étape F3.4) : renvoie le HTML, que la page passe ensuite à
 * /api/generate-pdf comme pour la facture. Patient, séances et montants sont lus côté serveur
 * avec l'identité de l'utilisateur connecté (api.payments.certificate vérifie l'appartenance).
 */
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
        const certificateRequest = parseCertificateRequest(body);
        if (!certificateRequest) {
            return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
        }

        const token = await getToken({ template: "convex" });
        if (!token) {
            return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
        }
        let practitioner: Awaited<ReturnType<typeof readPractitionerProfile>>;
        try {
            practitioner = await readPractitionerProfile(token);
        } catch (error) {
            console.error("generate-certificate: lecture du profil praticien échouée", error instanceof Error ? error.name : "unknown");
            return NextResponse.json({ error: "Impossible de générer l'attestation" }, { status: 500 });
        }
        if ("response" in practitioner) {
            return practitioner.response;
        }

        let certificate;
        try {
            certificate = await fetchQuery(api.payments.certificate, certificateRequest, { token });
        } catch (error) {
            // Patient absent ou d'un autre compte (getOwned) : 404, sans dire lequel.
            if (error instanceof ConvexError && error.data === NOT_FOUND.patients) {
                return NextResponse.json({ error: NOT_FOUND.patients }, { status: 404 });
            }
            console.error(
                "generate-certificate: lecture des séances échouée",
                error instanceof ConvexError && typeof error.data === "string" ? error.data : error instanceof Error ? error.name : "unknown",
            );
            return NextResponse.json({ error: "Impossible de générer l'attestation" }, { status: 500 });
        }

        if (certificate.missingTariffDates.length > 0) {
            return NextResponse.json(
                { error: `Tarif manquant pour les séances du ${certificate.missingTariffDates.map(formatDateToFrLocale).join(", ")}` },
                { status: 422 },
            );
        }
        if (certificate.seances.length === 0) {
            return NextResponse.json(
                { error: `Aucune séance payée en ${certificateRequest.year}` },
                { status: 422 },
            );
        }

        const html = generateCertificateHtml(
            {
                firstName: certificate.firstName,
                lastName: certificate.lastName,
                payer: certificate.payer,
                year: certificateRequest.year,
                seances: certificate.seances,
                total: certificate.total,
            },
            practitioner.profile,
        );
        return NextResponse.json({ html });
    } catch (error) {
        // Ne pas logger le contenu de l'attestation : seulement le type d'erreur.
        console.error("generate-certificate: échec", error instanceof Error ? error.name : "unknown");
        return NextResponse.json({ error: "Impossible de générer l'attestation" }, { status: 500 });
    }
}
