/**
 * Rappels de séance par e-mail (étape F4.1 de docs/feature-proposals.md) : fenêtre d'envoi et
 * contenu de l'e-mail. Utilisé par convex/reminders.ts (cron horaire, convex/crons.ts).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Aucun import : pas de dépendance au fuseau du runtime ni à `Intl`.
 */

/** Un rappel part au plus tôt 24 h avant le début de la séance... */
export const REMINDER_LEAD_MAX_MS = 24 * 60 * 60 * 1000;
/** ... et pas pour une séance qui commence dans moins de 2 h (prise trop tard, rappel inutile). */
export const REMINDER_LEAD_MIN_MS = 2 * 60 * 60 * 1000;

/** Date et heure locales d'une séance, formats du schéma : "YYYY-MM-DD" et "HH:mm". */
export type LocalSlot = { date: string; time: string };

const pad = (value: number) => String(value).padStart(2, "0");

/** Dernier dimanche du mois (`month` 0-11) en UTC, à 01:00 UTC : bascule d'heure en Europe. */
function lastSundayAt1Utc(year: number, month: number): number {
    const lastDay = new Date(Date.UTC(year, month + 1, 0));
    const day = lastDay.getUTCDate() - lastDay.getUTCDay();
    return Date.UTC(year, month, day, 1);
}

/**
 * Décalage de l'heure de Paris (Europe/Paris) à l'instant `ms` : +2 h entre le dernier dimanche
 * de mars et le dernier dimanche d'octobre à 01:00 UTC, +1 h sinon. Les séances sont saisies en
 * heure locale du cabinet (France métropolitaine) ; les fonctions Convex tournent en UTC.
 */
export function parisOffsetMs(ms: number): number {
    const year = new Date(ms).getUTCFullYear();
    const summer = ms >= lastSundayAt1Utc(year, 2) && ms < lastSundayAt1Utc(year, 9);
    return (summer ? 2 : 1) * 60 * 60 * 1000;
}

/** Instant `ms` -> date et heure locales à Paris, aux formats des séances. */
export function toParisSlot(ms: number): LocalSlot {
    const local = new Date(ms + parisOffsetMs(ms));
    return {
        date: `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`,
        time: `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`,
    };
}

/** Clé triable "YYYY-MM-DD HH:mm" : les comparaisons de chaînes suivent l'ordre chronologique. */
export const slotKey = (slot: LocalSlot) => `${slot.date} ${slot.time}`;

/**
 * Fenêtre des séances à rappeler lors d'un passage du cron à l'instant `nowMs` : début dans
 * ]now + 2 h, now + 24 h]. Le cron est horaire : une séance y entre environ 24 h avant son début,
 * et un passage manqué est rattrapé au suivant (`reminderSentAt` évite les doublons).
 */
export function reminderWindow(nowMs: number): { from: LocalSlot; to: LocalSlot } {
    return {
        from: toParisSlot(nowMs + REMINDER_LEAD_MIN_MS),
        to: toParisSlot(nowMs + REMINDER_LEAD_MAX_MS),
    };
}

/** La séance commence-t-elle dans la fenêtre (bornes exclue / incluse) ? */
export function isInWindow(slot: LocalSlot, window: { from: LocalSlot; to: LocalSlot }): boolean {
    const key = slotKey(slot);
    return key > slotKey(window.from) && key <= slotKey(window.to);
}

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

/** "2026-12-23" -> "mercredi 23 décembre 2026" (calcul en UTC : aucun décalage de jour). */
export function formatLongDate(date: string): string {
    const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return `${WEEKDAYS[weekday]} ${day} ${MONTHS[month - 1]} ${year}`;
}

/** "09:30" -> "9h30". */
export function formatTime(time: string): string {
    const [hours = "0", minutes = "00"] = time.split(":");
    return `${Number(hours)}h${minutes}`;
}

const escapeHtml = (value: string) =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

export type ReminderEmailInput = {
    date: string;
    time: string;
    practitionerName: string;
    /** Adresse du cabinet (profil), facultative. */
    practitionerAddress?: string;
    /** E-mail de contact du praticien (profil) : pour prévenir d'un empêchement. */
    contactEmail: string;
};

/**
 * Objet, HTML et texte du rappel. Contenu minimal (docs/feature-proposals.md, section 2) :
 * date, heure, nom et adresse du praticien, e-mail pour prévenir. Ni le type de séance, ni le
 * nom du patient, ni la profession du praticien, ni aucune note.
 */
export function reminderEmail(input: ReminderEmailInput): { subject: string; html: string; text: string } {
    const when = `le ${formatLongDate(input.date)} à ${formatTime(input.time)}`;
    const subject = `Rappel de votre rendez-vous ${when}`;
    const address = input.practitionerAddress?.trim();

    const lines = [
        "Bonjour,",
        `Nous vous rappelons votre rendez-vous ${when} avec ${input.practitionerName}.`,
        ...(address ? [`Adresse : ${address}`] : []),
        `En cas d'empêchement, merci de prévenir au ${input.contactEmail}.`,
        "Ce message est envoyé automatiquement. Pour ne plus recevoir ces rappels, contactez votre praticien.",
    ];
    const text = `${lines.join("\n\n")}\n\n${input.practitionerName}\n`;

    // Style en ligne (les clients mail ignorent les feuilles de style), palette Pollorga
    // comme app/api/send/reminder-email-template.tsx.
    const paragraph = 'style="color:#1D2734;font-size:16px;line-height:1.6;margin:0 0 16px 0;"';
    const body = lines.map((line) => `<p ${paragraph}>${escapeHtml(line)}</p>`).join("");
    const html =
        '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8" />' +
        '<meta name="viewport" content="width=device-width, initial-scale=1" /></head>' +
        '<body style="margin:0;padding:0;background-color:#F6F5EE;font-family:\'Hanken Grotesk\',\'Helvetica Neue\',Arial,sans-serif;">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F6F5EE;border-collapse:collapse;"><tbody><tr>' +
        '<td align="center" style="padding:24px 12px;">' +
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E0DDD2;border-collapse:collapse;"><tbody><tr>' +
        `<td style="padding:24px;">${body}` +
        `<p style="color:#1D2734;font-size:16px;line-height:1.6;margin:24px 0 0 0;font-weight:600;">${escapeHtml(input.practitionerName)}</p>` +
        "</td></tr></tbody></table></td></tr></tbody></table></body></html>";

    return { subject, html, text };
}
