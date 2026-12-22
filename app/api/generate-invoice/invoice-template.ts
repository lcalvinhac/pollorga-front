import { capitalize, formatDateToFrLocale, parseLocalDate } from "@/lib/utils";
import { getSeancePrice, type Tariff } from "@/lib/pricing";
import { escapeHtml } from "@/lib/escape-html";
import { billedSeanceLabel, formatEuros, MISSING_TARIFF_LABEL } from "@/lib/billing";
import type { Doc } from "@/convex/_generated/dataModel";
import { INVOICE_CSS } from "./invoice-styles";
import type { PractitionerProfile } from "../_lib/practitioner-profile";

// Forme reçue du client : la durée est un nombre entier de minutes, comme dans le schéma ;
// `isNew` vient de api.seance.get_new_patient_seance_ids (tarif « nouveau patient ») ;
// `attendance` : jamais "cancelled" ici, et "missed" seulement si le praticien facture les absences
// (vérifié par la route, étape F1.2).
export type InvoiceSeance = Pick<Doc<"seances">, "date" | "type" | "attendance"> & { duration: number; isNew: boolean };

export interface InvoiceData {
  firstName: string;
  lastName: string;
  /**
   * Responsable légal du patient (étape F1.4), lu côté serveur : nommé comme payeur, le patient
   * restant nommé comme patient. Absent si le patient n'en a pas.
   */
  payer?: { name: string; relation: string };
  /** Toujours au moins une séance (vérifié par parseInvoiceData). */
  seances: [InvoiceSeance, ...InvoiceSeance[]];
}

/**
 * Prix d'une séance d'après `tariffs`, les tarifs du compte lus côté serveur
 * (api.tariffs.for_pricing, étape F2.2), comme get_monthly_billing : jamais envoyés par le client.
 */
export function seanceRate(seance: InvoiceSeance, tariffs: readonly Tariff[]): number | null {
  return getSeancePrice(tariffs, seance.type, seance.duration, seance.isNew);
}

/** Lignes du tableau des séances. Toute valeur est échappée. */
function renderSeanceRows(seances: readonly InvoiceSeance[], tariffs: readonly Tariff[]): string {
  return seances
    .map((seance) => {
      const rate = seanceRate(seance, tariffs);
      return `
                <tr>
                  <td>${escapeHtml(formatDateToFrLocale(seance.date))}</td>
                  <td>${escapeHtml(billedSeanceLabel(seance.type, seance.attendance))}</td>
                  <td>${escapeHtml(seance.duration)} min</td>
                  <td>${rate === null ? escapeHtml(MISSING_TARIFF_LABEL) : escapeHtml(formatEuros(rate))}</td>
                </tr>
              `;
    })
    .join("");
}

/** Libellé d'un numéro ADELI (9 chiffres) ou RPPS (11 chiffres) ; format vérifié à l'enregistrement et à la lecture du profil (validatePractitionerFields). */
function adeliOrRppsLabel(value: string): string {
  return value.replace(/\s+/g, "").length === 9 ? "N° ADELI" : "N° RPPS";
}

/** Adresse et identifiants facultatifs du praticien (SIRET, ADELI/RPPS) : une ligne par valeur renseignée, échappée. */
export function renderPractitionerIdentifiers(practitioner: PractitionerProfile): string {
  const lines: string[] = [];
  if (practitioner.address) lines.push(escapeHtml(practitioner.address));
  if (practitioner.siret) lines.push(`SIRET&nbsp;: ${escapeHtml(practitioner.siret)}`);
  if (practitioner.adeliOrRpps) {
    lines.push(`${adeliOrRppsLabel(practitioner.adeliOrRpps)}&nbsp;: ${escapeHtml(practitioner.adeliOrRpps)}`);
  }
  return lines.map((line) => `<p>${line}</p>`).join("\n            ");
}

/**
 * `practitioner` : profil du compte connecté, lu côté serveur (jamais envoyé par le client).
 * `invoiceNumber` : numéro attribué par api.invoices.issue, ou `null` pour l'aperçu (aucun numéro).
 * `tariffs` : tarifs du compte connecté (voir seanceRate).
 */
export function generateInvoiceHtml(
  data: InvoiceData,
  practitioner: PractitionerProfile,
  invoiceNumber: string | null,
  tariffs: readonly Tariff[],
): string {
  const { seances } = data;
  const hasNewPatientRate = seances.some((seance) => seance.isNew);
  // Toute valeur venant du client est échappée avant d'entrer dans le HTML.
  const firstName = escapeHtml(data.firstName);
  const lastName = escapeHtml(data.lastName);
  const payer = data.payer
    ? `<p class="payer">Payeur&nbsp;: ${escapeHtml(data.payer.name)} (${escapeHtml(data.payer.relation)})</p>`
    : "";
  const practitionerName = escapeHtml(practitioner.name);
  const profession = escapeHtml(practitioner.profession);
  const contactEmail = escapeHtml(practitioner.contactEmail);

  const totalAmount = escapeHtml(formatEuros(seances.reduce((sum, seance) => sum + (seanceRate(seance, tariffs) ?? 0), 0)));

  const firstSeanceDate = parseLocalDate(seances[0].date);
  const month = escapeHtml(capitalize(firstSeanceDate.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })));

  const now = new Date();
  const today = now.toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  const nowTime = now.toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" });

  return `
<!DOCTYPE html>
<html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Facture - ${firstName} ${lastName}</title>
      <style>${INVOICE_CSS}</style>
    </head>
    <body>
      <div class="invoice-container">
        <!-- Header -->
        <div class="invoice-header">
          <div class="practitioner-info">
            <h1>${practitionerName}</h1>
            <p>${profession}</p>
            <p>${contactEmail}</p>
            ${renderPractitionerIdentifiers(practitioner)}
          </div>
          <div class="invoice-details">
            <h2>Facture</h2>
            ${
              invoiceNumber === null
                ? "<p class=\"invoice-number\">Aperçu&nbsp;: numéro attribué au téléchargement ou à l'envoi</p>"
                : `<p class="invoice-number">Facture n° ${escapeHtml(invoiceNumber)}</p>`
            }
            <p>Date&nbsp;: ${today}</p>
            <p>Période&nbsp;: ${month}</p>
          </div>
        </div>

        <!-- Patient Info -->
        <div class="patient-info">
          <h3>
            Patient&nbsp;: ${firstName} ${lastName}
            ${hasNewPatientRate ? '<span class="new-patient-badge">Nouveau patient</span>' : ""}
          </h3>
          ${payer}
          <p>Facture pour les séances du mois de&nbsp;: ${month}</p>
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
            ${renderSeanceRows(seances, tariffs)}
          </tbody>
        </table>

        <!-- Total Section -->
        <div class="total-section">
          <div class="total-row">
            <span>Nombre de séances&nbsp;:</span>
            <span>${seances.length}</span>
          </div>
          <div class="total-row">
            <span>Sous-total&nbsp;:</span>
            <span>${totalAmount}</span>
          </div>
          <div class="total-row">
            <span>Total à payer&nbsp;:</span>
            <span>${totalAmount}</span>
          </div>
        </div>

        <!-- Payment Info -->
        <div class="payment-info">
          <h4>Informations de paiement</h4>
          <p><strong>Mode de paiement&nbsp;:</strong> Espèces / Chèque / Virement</p>
          <p><strong>Échéance&nbsp;:</strong> Paiement à réception de facture</p>
          <p><strong>Note&nbsp;:</strong> Cette facture peut être utilisée pour vos remboursements mutuelle/assurance.</p>
        </div>

        <!-- Footer -->
        <div class="footer">
          <p>Merci pour votre confiance • ${practitionerName} - ${profession}</p>
          <p>Cette facture a été générée le ${today} à ${nowTime}</p>
          <p class="footer-mention">Facture établie avec Pollorga</p>
        </div>
      </div>
    </body>
    </html>
    `;
}
