import { auth } from "@clerk/nextjs/server";
import { capitalize, parseLocalDate } from "@/lib/utils";
import { getSeancePrice } from "@/lib/pricing";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { Doc } from "@/convex/_generated/dataModel";
import { isSeanceType } from "@/convex/lib/seanceType";

// Forme reçue du client : la durée arrive déjà convertie en nombre (ou null) ;
// `isNew` vient de api.seance.get_new_patient_seance_ids (tarif « nouveau patient »).
type Seance = Pick<Doc<"seances">, "date" | "type"> & { duration: number | null; isNew: boolean };

interface InvoiceData {
  firstName: string;
  lastName: string;
  /** Toujours au moins une séance (vérifié par parseInvoiceData). */
  seances: [Seance, ...Seance[]];
}

const MAX_SEANCES = 100;
const MAX_FIELD_LENGTH = 200;

/** Échappe une valeur avant de l'insérer dans le HTML de la facture. */
function escapeHtml(value: string | number | null | undefined): string {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function isShortString(value: unknown): value is string {
    return typeof value === "string" && value.length > 0 && value.length <= MAX_FIELD_LENGTH;
}

function parseInvoiceData(body: unknown): InvoiceData | null {
    if (!body || typeof body !== "object") return null;
    const { firstName, lastName, seances } = body as Record<string, unknown>;
    if (!isShortString(firstName) || !isShortString(lastName)) return null;
    if (!Array.isArray(seances) || seances.length === 0 || seances.length > MAX_SEANCES) return null;

    const parsed: Seance[] = [];
    for (const seance of seances) {
        if (!seance || typeof seance !== "object") return null;
        const { date, type, duration, isNew } = seance as Record<string, unknown>;
        if (!isShortString(date) || !isSeanceType(type)) return null;
        if (duration !== null && !(typeof duration === "number" && Number.isFinite(duration))) return null;
        parsed.push({ date, type, duration, isNew: isNew === true });
    }

    const [first, ...rest] = parsed;
    if (!first) return null;

    return { firstName, lastName, seances: [first, ...rest] };
}

export async function POST(request: NextRequest) {
    const { userId } = await auth();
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

        const untariffed = data.seances.filter((seance) => getSeancePrice(seance.type, seance.duration ?? "", seance.isNew) === null);
        if (untariffed.length > 0) {
            return NextResponse.json(
                { error: `Aucun tarif pour : ${untariffed.map((s) => `${s.date} (${s.type}, ${s.duration} min)`).join(", ")}` },
                { status: 422 },
            );
        }

        const html = generateInvoiceHtml(data);

        return NextResponse.json({ html})
    } catch (error) {
        // Ne pas logger le contenu de la facture : seulement le type d'erreur.
        console.error("generate-invoice: échec", error instanceof Error ? error.name : "unknown");
        return NextResponse.json({ error: "Impossible de générer la facture" }, { status: 500 });
    }
}

function generateInvoiceHtml(data: InvoiceData): string {
    const { seances } = data;
    const hasNewPatientRate = seances.some((seance) => seance.isNew);
    // Toute valeur venant du client est échappée avant d'entrer dans le HTML.
    const firstName = escapeHtml(data.firstName);
    const lastName = escapeHtml(data.lastName);

    const rateOf = (seance: Seance) => getSeancePrice(seance.type, seance.duration ?? "", seance.isNew);
    const totalAmount = seances.reduce((sum, seance) => sum + (rateOf(seance) ?? 0), 0);

    const firstSeanceDate = parseLocalDate(seances[0].date);
    const month = escapeHtml(capitalize(firstSeanceDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })));

    return `
<!DOCTYPE html>
<html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Facture - ${firstName} ${lastName}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          line-height: 1.6;
          color: #333;
          background: #fff;
        }

        .invoice-container {
          max-width: 800px;
          margin: 0 auto;
          padding: 40px 20px;
          background: white;
        }

        .invoice-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 40px;
          border-bottom: 3px solid #667eea;
          padding-bottom: 20px;
        }

        .practitioner-info h1 {
          color: #667eea;
          font-size: 28px;
          font-weight: 600;
          margin-bottom: 5px;
        }

        .practitioner-info p {
          color: #666;
          font-size: 14px;
        }

        .invoice-details {
          text-align: right;
        }

        .invoice-details h2 {
          color: #333;
          font-size: 24px;
          margin-bottom: 10px;
        }

        .invoice-details p {
          color: #666;
          font-size: 14px;
        }

        .patient-info {
          background: #f8f9ff;
          border: 1px solid #e3e8ff;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 30px;
        }

        .patient-info h3 {
          color: #4c51bf;
          font-size: 18px;
          margin-bottom: 10px;
        }

        .patient-info p {
          color: #5a5a5a;
          font-size: 16px;
        }

        .new-patient-badge {
          display: inline-block;
          background: #fef3c7;
          color: #d97706;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          margin-left: 10px;
          text-transform: uppercase;
        }

        .seances-table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 30px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          border-radius: 8px;
          overflow: hidden;
        }

        .seances-table th {
          background: #667eea;
          color: white;
          padding: 15px;
          text-align: left;
          font-weight: 600;
        }

        .seances-table td {
          padding: 15px;
          border-bottom: 1px solid #e5e7eb;
        }

        .seances-table tr:nth-child(even) {
          background: #f9fafb;
        }

        .seances-table tr:hover {
          background: #f3f4f6;
        }

        .total-section {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 30px;
        }

        .total-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 10px;
        }

        .total-row:last-child {
          margin-bottom: 0;
          padding-top: 10px;
          border-top: 2px solid #16a34a;
          font-size: 18px;
          font-weight: 600;
          color: #16a34a;
        }

        .payment-info {
          background: #fff7ed;
          border: 1px solid #fed7aa;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 20px;
        }

        .payment-info h4 {
          color: #ea580c;
          font-size: 16px;
          margin-bottom: 10px;
        }

        .payment-info p {
          color: #5a5a5a;
          font-size: 14px;
          margin-bottom: 5px;
        }

        .footer {
          text-align: center;
          color: #9ca3af;
          font-size: 12px;
          border-top: 1px solid #e5e7eb;
          padding-top: 20px;
        }

        @media print {
          body { background: white; }
          .invoice-container { padding: 20px; }
        }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <!-- Header -->
        <div class="invoice-header">
          <div class="practitioner-info">
            <h1>Louis Pollart</h1>
            <p>Psychomotricien</p>
            <p>📧 facturation@pollorga.org</p>
          </div>
          <div class="invoice-details">
            <h2>FACTURE</h2>
            <p>Date: ${new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })}</p>
            <p>Période: ${month}</p>
          </div>
        </div>

        <!-- Patient Info -->
        <div class="patient-info">
          <h3>
            Patient: ${firstName} ${lastName}
            ${hasNewPatientRate ? '<span class="new-patient-badge">Nouveau Patient</span>' : ''}
          </h3>
          <p>Facture pour les séances du mois de : ${month}</p>
        </div>

        <!-- Seances Table -->
        <table class="seances-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type de séance</th>
              <th>Durée</th>
              <th>Tarif</th>
            </tr>
          </thead>
          <tbody>
            ${seances.map(seance => {
              const rate = rateOf(seance);
              return `
                <tr>
                  <td>${escapeHtml(seance.date)}</td>
                  <td>${escapeHtml(seance.type)}</td>
                  <td>${escapeHtml(seance.duration)} min</td>
                  <td>${rate === null ? "À définir" : `${escapeHtml(rate)} €`}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>

        <!-- Total Section -->
        <div class="total-section">
          <div class="total-row">
            <span>Nombre de séances:</span>
            <span>${seances.length}</span>
          </div>
          <div class="total-row">
            <span>Sous-total:</span>
            <span>${totalAmount} €</span>
          </div>
          <div class="total-row">
            <span><strong>TOTAL À PAYER:</strong></span>
            <span><strong>${totalAmount} €</strong></span>
          </div>
        </div>

        <!-- Payment Info -->
        <div class="payment-info">
          <h4>💳 Informations de paiement</h4>
          <p><strong>Mode de paiement:</strong> Espèces / Chèque / Virement</p>
          <p><strong>Échéance:</strong> Paiement à réception de facture</p>
          <p><strong>Note:</strong> Cette facture peut être utilisée pour vos remboursements mutuelle/assurance.</p>
        </div>

        <!-- Footer -->
        <div class="footer">
          <p>Merci pour votre confiance • Louis Pollart - Psychomotricien</p>
          <p>Cette facture a été générée le ${new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' })} à ${new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris' })}</p>
        </div>
      </div>
    </body>
    </html>
    `
}
