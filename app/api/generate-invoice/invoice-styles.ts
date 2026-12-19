/**
 * Palette de la facture (docs/design-system.md, T16) : hex de la palette Pollorga, en constantes
 * car Tailwind et les variables CSS de l'app ne sont pas disponibles dans ce HTML embarqué.
 * Mise en page d'impression A4 sans aplat de couleur : lisible imprimée en noir et blanc.
 */
const TEXT_COLOR = "#1D2734"; // marine : texte, titres, total, filets du tableau et du total
const SECONDARY_TEXT_COLOR = "#676D74"; // texte secondaire
const BORDER_COLOR = "#E0DDD2"; // traits, bordures
const ACCENT_COLOR = "#306AA1"; // accent unique : filet d'en-tête
const BADGE_TEXT_COLOR = "#8B6118"; // badge « Nouveau patient » (texte et contour or foncé)
const BADGE_BACKGROUND = "#F9F1DC"; // badge « Nouveau patient » (fond or clair)
const PAGE_BACKGROUND = "#FFFFFF";

const FONT_STACK = `"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif`;

/** Feuille de style embarquée dans le HTML de la facture (Tailwind n'y est pas disponible). */
export const INVOICE_CSS = `
@page {
  size: A4;
  margin: 16mm;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: ${FONT_STACK};
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  color: ${TEXT_COLOR};
  background: ${PAGE_BACKGROUND};
}

/* Les marges de page viennent de @page : pas de largeur maximale ni de padding ici. */
.invoice-container {
  background: ${PAGE_BACKGROUND};
}

.invoice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
  padding-bottom: 18px;
  border-bottom: 2px solid ${ACCENT_COLOR};
  margin-bottom: 24px;
}

.practitioner-info h1 {
  color: ${TEXT_COLOR};
  font-size: 22px;
  font-weight: 600;
  margin: 0 0 4px;
}

.practitioner-info p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 13px;
}

/* Au plus la moitié de la largeur : la ligne d'aperçu, longue, ne comprime pas le nom du praticien. */
.invoice-details {
  max-width: 50%;
  text-align: right;
}

.invoice-details h2 {
  color: ${TEXT_COLOR};
  font-size: 26px;
  font-weight: 700;
  line-height: 1.2;
  margin: 0 0 2px;
}

.invoice-details p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 13px;
}

.invoice-details p.invoice-number {
  color: ${TEXT_COLOR};
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 6px;
}

.patient-info {
  border: 1px solid ${BORDER_COLOR};
  border-radius: 0;
  padding: 14px 18px;
  margin-bottom: 24px;
}

.patient-info h3 {
  color: ${TEXT_COLOR};
  font-size: 17px;
  font-weight: 600;
  margin: 0 0 4px;
}

.patient-info p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 14px;
}

.patient-info p.payer {
  color: ${TEXT_COLOR};
  margin-bottom: 4px;
}

/* Contour en plus du fond : le badge reste visible imprimé en noir et blanc. */
.new-patient-badge {
  display: inline-block;
  border: 1px solid ${BADGE_TEXT_COLOR};
  color: ${BADGE_TEXT_COLOR};
  background: ${BADGE_BACKGROUND};
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  margin-left: 8px;
  vertical-align: 2px;
}

.seances-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 24px;
}

/* En-tête répété en haut de chaque page quand le tableau passe sur plusieurs pages. */
.seances-table thead {
  display: table-header-group;
}

.seances-table th {
  color: ${TEXT_COLOR};
  padding: 8px 12px;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1.5px solid ${TEXT_COLOR};
}

.seances-table td {
  padding: 7px 12px;
  border-bottom: 1px solid ${BORDER_COLOR};
}

/* Durée et Tarif alignés à droite. */
.seances-table th:nth-child(n+3),
.seances-table td:nth-child(n+3) {
  text-align: right;
}

.seances-table tr {
  break-inside: avoid;
}

.total-section {
  break-inside: avoid;
  margin: 0 0 24px auto;
  width: 55%;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 0;
  color: ${SECONDARY_TEXT_COLOR};
}

.total-row:last-child {
  margin-top: 6px;
  padding-top: 10px;
  border-top: 2px solid ${TEXT_COLOR};
  color: ${TEXT_COLOR};
  font-size: 22px;
  font-weight: 700;
}

.payment-info {
  break-inside: avoid;
  border-top: 1px solid ${BORDER_COLOR};
  padding-top: 14px;
  margin-bottom: 24px;
}

.payment-info h4 {
  color: ${TEXT_COLOR};
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 6px;
}

.payment-info p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 13px;
  margin-bottom: 3px;
}

.payment-info strong {
  color: ${TEXT_COLOR};
  font-weight: 600;
}

.footer {
  break-inside: avoid;
  text-align: center;
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 12px;
  border-top: 1px solid ${BORDER_COLOR};
  padding-top: 14px;
}

.footer-mention {
  margin-top: 6px;
}
`;
