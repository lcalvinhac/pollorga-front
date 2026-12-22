import { v, type Infer } from "convex/values";
import { formatDateToFrLocale, isValidDate, isValidTime, timeToMinutes } from "@/lib/time";

/**
 * Horaires d'ouverture et fermetures du cabinet (étape F4.2 de docs/feature-proposals.md).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Il n'importe que `convex/values` et `lib/time.ts`, il peut donc être importé côté client.
 *
 * - Une fermeture (table `unavailability`) couvre des jours entiers, de `from` à `to` inclus
 *   ("YYYY-MM-DD") : congés, jours fériés, formation.
 * - Les horaires d'ouverture (`practitioners.workingHours`) donnent une plage par jour de la
 *   semaine. Absents : aucune restriction. Présents, un jour sans plage est un jour fermé.
 *
 * Ni l'un ni l'autre n'empêche de poser une séance : `seance.check_time_slot` renvoie un
 * avertissement, jamais une erreur. Seule la récurrence de la modale de création
 * (`components/modals/seance-create-modal.tsx`) saute les jours de fermeture.
 *
 * Le schéma ne porte que la forme : les règles (jour 1-7 unique, `start` < `end`, `from` <= `to`,
 * au plus un an) sont dans `workingHoursError` et `unavailabilityError`, que toute écriture appelle.
 */

/** Jour de la semaine ISO : 1 = lundi ... 7 = dimanche. */
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const WEEKDAY_LABELS: Record<Weekday, string> = {
    1: "Lundi",
    2: "Mardi",
    3: "Mercredi",
    4: "Jeudi",
    5: "Vendredi",
    6: "Samedi",
    7: "Dimanche",
};

export const workingHoursValidator = v.array(
    v.object({
        weekday: v.number(),
        /** "HH:MM", début de la plage. */
        start: v.string(),
        /** "HH:MM", fin de la plage (exclue), après `start`. */
        end: v.string(),
    }),
);

export type WorkingHours = Infer<typeof workingHoursValidator>;

export const unavailabilityFields = {
    userId: v.string(),
    /** Premier jour fermé, "YYYY-MM-DD". */
    from: v.string(),
    /** Dernier jour fermé (inclus), "YYYY-MM-DD", égal ou après `from`. */
    to: v.string(),
    /** Motif affiché dans l'agenda (« Congés », « Formation »...). */
    label: v.string(),
};

export const UNAVAILABILITY_LABEL_MAX = 60;
/** Une fermeture couvre au plus un an : au-delà, c'est probablement une erreur de saisie. */
export const UNAVAILABILITY_MAX_DAYS = 366;

/** Avertissement renvoyé par `seance.check_time_slot` (jamais bloquant). */
export const slotWarningValidator = v.union(
    v.object({ kind: v.literal("closed"), label: v.string(), from: v.string(), to: v.string() }),
    v.object({ kind: v.literal("outside_hours"), start: v.string(), end: v.string() }),
    v.object({ kind: v.literal("closed_weekday") }),
);

export type SlotWarning = Infer<typeof slotWarningValidator>;

export function isWeekday(value: number): value is Weekday {
    return Number.isInteger(value) && value >= 1 && value <= 7;
}

/** Jour de la semaine ISO de "YYYY-MM-DD" (calendrier seul, sans fuseau). */
export function weekdayOf(date: string): Weekday {
    const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
    const sunday0 = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    return (sunday0 === 0 ? 7 : sunday0) as Weekday;
}

/** Nombre de jours de `from` à `to` inclus. */
export function daysBetween(from: string, to: string): number {
    const toUtc = (date: string) => {
        const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
        return Date.UTC(year, month - 1, day);
    };
    return Math.round((toUtc(to) - toUtc(from)) / 86_400_000) + 1;
}

/** Message d'erreur pour des horaires invalides, ou `null`. Partagé par Paramètres et le serveur. */
export function workingHoursError(hours: WorkingHours): string | null {
    // `[]` voudrait dire « fermé tous les jours » : on retire plutôt les horaires (`null`).
    if (hours.length === 0) return "Cochez au moins un jour d'ouverture, ou retirez les horaires";
    const seen = new Set<number>();
    for (const range of hours) {
        if (!isWeekday(range.weekday)) return "Jour de la semaine invalide";
        const label = WEEKDAY_LABELS[range.weekday];
        if (seen.has(range.weekday)) return `${label} : une seule plage par jour`;
        seen.add(range.weekday);
        if (!isValidTime(range.start) || !isValidTime(range.end)) return `${label} : heure invalide`;
        if (timeToMinutes(range.end) <= timeToMinutes(range.start)) {
            return `${label} : l'heure de fin doit suivre l'heure de début`;
        }
    }
    return null;
}

/** Message d'erreur pour une fermeture invalide, ou `null`. */
export function unavailabilityError(period: { from: string; to: string; label: string }): string | null {
    if (!isValidDate(period.from) || !isValidDate(period.to)) return "Date invalide";
    if (period.to < period.from) return "La date de fin doit être le jour de début ou après";
    if (daysBetween(period.from, period.to) > UNAVAILABILITY_MAX_DAYS) return "Une fermeture couvre au plus un an";
    const label = period.label.trim();
    if (!label) return "Indiquez un motif";
    if (label.length > UNAVAILABILITY_LABEL_MAX) return `Motif trop long (${UNAVAILABILITY_LABEL_MAX} caractères au plus)`;
    return null;
}

/** Fermeture qui couvre `date`, ou `undefined`. */
export function closureOn<T extends { from: string; to: string }>(periods: readonly T[], date: string): T | undefined {
    return periods.find((period) => period.from <= date && date <= period.to);
}

/**
 * Avertissement pour la séance [time, time + duration[ le jour `date`, ou `null` si le créneau
 * est dans les horaires et hors fermeture. Une fermeture passe avant les horaires.
 */
export function slotWarning(
    periods: readonly { from: string; to: string; label: string }[],
    workingHours: WorkingHours | undefined,
    date: string,
    time: string,
    duration: number,
): SlotWarning | null {
    const closure = closureOn(periods, date);
    if (closure) return { kind: "closed", label: closure.label, from: closure.from, to: closure.to };
    if (!workingHours) return null;

    const range = workingHours.find((hours) => hours.weekday === weekdayOf(date));
    if (!range) return { kind: "closed_weekday" };
    const start = timeToMinutes(time);
    if (start < timeToMinutes(range.start) || start + duration > timeToMinutes(range.end)) {
        return { kind: "outside_hours", start: range.start, end: range.end };
    }
    return null;
}

/** Texte d'un avertissement, pour la modale de séance. */
export function slotWarningMessage(warning: SlotWarning): string {
    switch (warning.kind) {
        case "closed":
            return warning.from === warning.to
                ? `Cabinet fermé ce jour-là (${warning.label}).`
                : `Cabinet fermé du ${formatDateToFrLocale(warning.from)} au ${formatDateToFrLocale(warning.to)} (${warning.label}).`;
        case "closed_weekday":
            return "Ce jour ne fait pas partie de vos horaires d'ouverture.";
        case "outside_hours":
            return `Créneau en dehors de vos horaires d'ouverture (${warning.start}-${warning.end}).`;
    }
}
