/**
 * Helpers de date et d'heure sans dépendance. Importé par convex/ : ne pas y
 * ajouter d'import (clsx, tailwind-merge...) qui grossirait le bundle Convex.
 * Le frontend continue d'importer depuis `@/lib/utils`, qui réexporte ce module.
 */

/** "2025-01-15" -> "Janvier". Le jour est ignoré, aucun décalage de fuseau (pas de `new Date("YYYY-MM-DD")`). */
export function formatMonth(date: string): string {
    const [year = 0, month = 1] = date.split("-").map(Number);
    const name = new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(new Date(year, month - 1, 1));
    return name.charAt(0).toUpperCase() + name.slice(1);
};

/** Dernier jour du mois (`month` 1-12) au format YYYY-MM-DD, sans passer par `toISOString()` (UTC). */
export function endOfMonthString(year: number, month: number): string {
    const lastDay = new Date(year, month, 0).getDate();
    return `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
};

/** Mois de l'année (`month` 1-12), forme des arguments des queries de facturation. */
export type YearMonth = { year: number; month: number };

/** Mois contenant `date` (par défaut aujourd'hui, heure locale). */
export function toYearMonth(date: Date = new Date()): YearMonth {
    return { year: date.getFullYear(), month: date.getMonth() + 1 };
};

/** Premier et dernier jour du mois (`month` 1-12) en "YYYY-MM-DD", bornes incluses des requêtes par plage. */
export function monthRange(year: number, month: number): { start: string; end: string } {
    return {
        start: `${year}-${String(month).padStart(2, "0")}-01`,
        end: endOfMonthString(year, month),
    };
};

export function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');

    return `${year}-${month}-${day}`;
};

/** Format des champs `date` des séances : "YYYY-MM-DD". Les requêtes par plage comparent ces chaînes. */
export const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Format des champs `time` des séances : "HH:MM" sur 24 h, celui produit par le TimePicker. */
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "YYYY-MM-DD" et jour existant dans le calendrier (refuse "2025-02-30" ou "2025-13-01"). */
export function isValidDate(date: string): boolean {
    const match = DATE_REGEX.exec(date);
    if (!match) return false;
    const [, year, month, day] = match.map(Number);
    if (year === undefined || month === undefined || day === undefined) return false;
    return month >= 1 && month <= 12 && day >= 1 && day <= new Date(year, month, 0).getDate();
};

/**
 * "YYYY-MM-DD" -> minuit heure locale. `new Date("YYYY-MM-DD")` lit la chaîne en UTC
 * et peut donner la veille selon le fuseau. Toute autre chaîne (ex. une date de naissance
 * enregistrée en ISO complet par les anciennes versions) passe par `new Date()`.
 */
export function parseLocalDate(value: string): Date {
    const match = DATE_REGEX.exec(value);
    if (!match) return new Date(value);
    const [, year, month, day] = match;
    return new Date(Number(year), Number(month) - 1, Number(day));
};

/**
 * `count` dates "YYYY-MM-DD" espacées de `intervalWeeks` semaines à partir de `start` (incluse).
 * Calcul en jours calendaires heure locale (comme `addWeeks` de date-fns) : pas de décalage au changement d'heure.
 */
export function recurringDates(start: string, intervalWeeks: number, count: number): string[] {
    const first = parseLocalDate(start);
    return Array.from({ length: count }, (_, i) =>
        formatDate(new Date(first.getFullYear(), first.getMonth(), first.getDate() + i * intervalWeeks * 7)),
    );
};

/**
 * "2026-12-08" -> "08/12/2026". Format d'affichage des dates de séance dans l'UI
 * et la facture PDF : passer par ce helper plutôt que par toLocaleDateString.
 * Jour lu en heure locale (parseLocalDate), sans décalage UTC.
 */
export function formatDateToFrLocale(dateStr: string): string {
    return parseLocalDate(dateStr).toLocaleDateString("fr-FR");
};

/** "HH:MM" sur 24 h, le format produit par le TimePicker. */
export function isValidTime(time: string): boolean {
    return TIME_REGEX.test(time);
};

export function timeToMinutes(time: string): number {
    const [hours = 0, minutes = 0] = time.split(':').map(Number);
    return hours * 60 + minutes;
};

export function minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    const paddedHours = String(hours).padStart(2, '0');
    const paddedMinutes = String(mins).padStart(2, '0');
    return `${paddedHours}:${paddedMinutes}`;
};

// Retourne null si la date est vide ou invalide (patients enregistrés sans date de naissance).
export function calculateAge(dateOfBirth: string): number | null {
    if (!dateOfBirth) return null;
    const dob = parseLocalDate(dateOfBirth);
    if (Number.isNaN(dob.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDifference = today.getMonth() - dob.getMonth();

    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < dob.getDate())) {
        age--;
    }

    return age;
}
