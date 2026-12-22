/**
 * Fichier CSV lisible par un tableur réglé en français (Excel, LibreOffice) : séparateur `;`,
 * virgule décimale, fins de ligne CRLF et BOM UTF-8 pour que les accents s'affichent.
 * Utilisé par le livre des recettes de la page Rapports (étape F3.3). Le contenu est construit
 * dans le navigateur et n'est jamais journalisé.
 */

const SEPARATOR = ";";
const BOM = "\uFEFF";

/** Montant en euros pour un tableur français : "1234,50", sans espace de milliers ni symbole. */
export function formatCsvAmount(value: number): string {
    return (Math.round(value * 100) / 100).toFixed(2).replace(".", ",");
}

/**
 * Champ CSV : entre guillemets s'il contient le séparateur, un guillemet ou un saut de ligne.
 * Un texte qui commence par `=`, `+`, `-` ou `@` est préfixé d'une apostrophe, pour qu'un tableur
 * ne l'exécute pas comme une formule (nom de patient saisi librement).
 */
function escapeField(value: string): string {
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Contenu d'un fichier CSV : en-tête puis lignes, champs déjà mis en forme. */
export function buildCsv(header: readonly string[], rows: readonly (readonly string[])[]): string {
    const lines = [header, ...rows].map((row) => row.map(escapeField).join(SEPARATOR));
    return `${BOM}${lines.join("\r\n")}\r\n`;
}

/** Télécharge `content` sous le nom `filename` (navigateur uniquement). */
export function downloadCsv(filename: string, content: string): void {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}
