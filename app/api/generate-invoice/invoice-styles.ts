/**
 * Palette de la facture (docs/design-system.md, T16) : hex de la palette Pollorga, en constantes
 * car Tailwind et les variables CSS de l'app ne sont pas disponibles dans ce HTML embarqué.
 */
const TEXT_COLOR = "#1D2734"; // marine : texte, titres, total
const SECONDARY_TEXT_COLOR = "#676D74"; // texte secondaire
const BORDER_COLOR = "#E0DDD2"; // traits, bordures
const BLOCK_BACKGROUND = "#F6F5EE"; // fonds de blocs (crème)
const ACCENT_COLOR = "#306AA1"; // accent unique : filet d'en-tête
const BADGE_TEXT_COLOR = "#8B6118"; // badge « Nouveau patient » (texte or foncé)
const BADGE_BACKGROUND = "#F9F1DC"; // badge « Nouveau patient » (fond or clair)
const PAGE_BACKGROUND = "#FFFFFF";

const FONT_STACK = `"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif`;

/** Feuille de style embarquée dans le HTML de la facture (Tailwind n'y est pas disponible). */
export const INVOICE_CSS = `
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: ${FONT_STACK};
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
  color: ${TEXT_COLOR};
  background: ${PAGE_BACKGROUND};
}

.invoice-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
  background: ${PAGE_BACKGROUND};
}

.invoice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 30px;
  border-bottom: 2px solid ${ACCENT_COLOR};
  padding-bottom: 20px;
}

.practitioner-info h1 {
  color: ${TEXT_COLOR};
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 5px;
}

.practitioner-info p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 14px;
}

.invoice-details {
  text-align: right;
}

.invoice-details h2 {
  color: ${TEXT_COLOR};
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 10px;
}

.invoice-details p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 14px;
}

.patient-info {
  background: ${BLOCK_BACKGROUND};
  border: 1px solid ${BORDER_COLOR};
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 24px;
}

.patient-info h3 {
  color: ${TEXT_COLOR};
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 10px;
}

.patient-info p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 16px;
}

.new-patient-badge {
  display: inline-block;
  background: ${BADGE_BACKGROUND};
  color: ${BADGE_TEXT_COLOR};
  padding: 2px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  margin-left: 10px;
  vertical-align: middle;
}

.seances-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 24px;
}

.seances-table th {
  background: ${BLOCK_BACKGROUND};
  color: ${TEXT_COLOR};
  padding: 10px 15px;
  text-align: left;
  font-size: 14px;
  font-weight: 600;
  border-bottom: 1px solid ${BORDER_COLOR};
}

.seances-table td {
  padding: 8px 15px;
  border-bottom: 1px solid ${BORDER_COLOR};
}

.seances-table th:last-child,
.seances-table td:last-child {
  text-align: right;
}

.seances-table tr {
  break-inside: avoid;
}

.total-section {
  border: 1px solid ${BORDER_COLOR};
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 24px;
}

.total-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  color: ${SECONDARY_TEXT_COLOR};
}

.total-row:last-child {
  margin-bottom: 0;
  padding-top: 10px;
  border-top: 1px solid ${BORDER_COLOR};
  font-size: 20px;
  font-weight: 700;
  color: ${TEXT_COLOR};
}

.payment-info {
  background: ${BLOCK_BACKGROUND};
  border: 1px solid ${BORDER_COLOR};
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 20px;
}

.payment-info h4 {
  color: ${TEXT_COLOR};
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 10px;
}

.payment-info p {
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 14px;
  margin-bottom: 5px;
}

.footer {
  text-align: center;
  color: ${SECONDARY_TEXT_COLOR};
  font-size: 12px;
  border-top: 1px solid ${BORDER_COLOR};
  padding-top: 20px;
}

.footer-mention {
  margin-top: 8px;
}

@media print {
  body { background: ${PAGE_BACKGROUND}; }
  .invoice-container { padding: 20px; }
}
`;
