import { formatDateToFrLocale } from "@/lib/utils";
import { escapeHtml } from "@/lib/escape-html";
import { formatEuros } from "@/lib/billing";
import { INVOICE_CSS } from "./invoice-styles";
import type { PractitionerProfile } from "../_lib/practitioner-profile";
import { renderPractitionerIdentifiers } from "./invoice-template";

/**
 * Attestation de paiement annuelle (étape F3.4 de docs/feature-proposals.md), rendue en PDF par
 * /api/generate-pdf comme la facture. Données lues côté serveur (api.payments.certificate) :
 * rien ne vient du corps de la requête, hormis l'année.
 */
export interface CertificateData {
  firstName: string;
  lastName: string;
  /** Responsable légal du patient (F1.3), nommé comme payeur ; absent sinon. */
  payer: { name: string; relation: string } | null;
  year: number;
  /** Séances payées de l'année : date et montant (euros). Ni type ni note (pour la mutuelle). */
  seances: { date: string; amount: number }[];
  total: number;
}

/** Montants alignés à droite, sur deux colonnes (la feuille de la facture en a quatre). */
const CERTIFICATE_CSS = `
.seances-table th:nth-child(2),
.seances-table td:nth-child(2) {
  text-align: right;
}

.certificate-statement {
  margin-bottom: 24px;
}

.signature {
  break-inside: avoid;
  margin: 0 0 32px auto;
  width: 55%;
}

.signature p {
  margin-bottom: 4px;
}

.signature .signature-space {
  height: 72px;
}
`;

/** `practitioner` : profil du compte connecté, lu côté serveur. Toute valeur est échappée. */
export function generateCertificateHtml(data: CertificateData, practitioner: PractitionerProfile): string {
  const patientName = `${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}`;
  const practitionerName = escapeHtml(practitioner.name);
  const profession = escapeHtml(practitioner.profession);
  const contactEmail = escapeHtml(practitioner.contactEmail);
  const year = escapeHtml(data.year);
  const total = escapeHtml(formatEuros(data.total));
  const payer = data.payer
    ? `<p class="payer">Payeur&nbsp;: ${escapeHtml(data.payer.name)} (${escapeHtml(data.payer.relation)})</p>`
    : "";

  const rows = data.seances
    .map((seance) => `
                <tr>
                  <td>${escapeHtml(formatDateToFrLocale(seance.date))}</td>
                  <td>${escapeHtml(formatEuros(seance.amount))}</td>
                </tr>
              `)
    .join("");

  const now = new Date();
  const today = now.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  const nowTime = now.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" });

  return `
<!DOCTYPE html>
<html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Attestation de paiement ${year} - ${patientName}</title>
      <style>${INVOICE_CSS}${CERTIFICATE_CSS}</style>
    </head>
    <body>
      <div class="invoice-container">
        <div class="invoice-header">
          <div class="practitioner-info">
            <h1>${practitionerName}</h1>
            <p>${profession}</p>
            <p>${contactEmail}</p>
            ${renderPractitionerIdentifiers(practitioner)}
          </div>
          <div class="invoice-details">
            <h2>Attestation de paiement</h2>
            <p class="invoice-number">Année ${year}</p>
            <p>Date&nbsp;: ${today}</p>
          </div>
        </div>

        <div class="patient-info">
          <h3>Patient&nbsp;: ${patientName}</h3>
          ${payer}
        </div>

        <p class="certificate-statement">
          Je soussigné(e) ${practitionerName}, ${profession}, atteste avoir reçu le paiement des séances
          suivantes, réalisées en ${year} pour ${patientName}.
        </p>

        <table class="seances-table">
          <thead>
            <tr>
              <th>Date de la séance</th>
              <th>Montant réglé</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>

        <div class="total-section">
          <div class="total-row">
            <span>Nombre de séances&nbsp;:</span>
            <span>${data.seances.length}</span>
          </div>
          <div class="total-row">
            <span>Total réglé&nbsp;:</span>
            <span>${total}</span>
          </div>
        </div>

        <div class="signature">
          <p>Fait le ${today}, pour servir et valoir ce que de droit.</p>
          <p>${practitionerName}</p>
          <div class="signature-space"></div>
        </div>

        <div class="footer">
          <p>${practitionerName} - ${profession}</p>
          <p>Cette attestation a été générée le ${today} à ${nowTime}</p>
          <p class="footer-mention">Attestation établie avec Pollorga</p>
        </div>
      </div>
    </body>
    </html>
    `;
}
