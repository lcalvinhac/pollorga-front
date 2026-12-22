import { v, type Infer } from "convex/values";
import { isValidTime, timeToMinutes } from "@/lib/time";
import { WEEKDAY_LABELS, isWeekday, weekdayOf } from "./unavailability";

/**
 * Liste d'attente (étape F4.3 de docs/feature-proposals.md).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Il n'importe que `convex/values`, `lib/time.ts` et `./unavailability`, il peut donc être
 * importé côté client.
 *
 * Un patient est en attente quand il a un champ `waitlist` et le statut `pending` (aucune
 * séance) : dès sa première séance, le trigger le passe en `active` et il quitte la liste sans
 * qu'on efface son entrée. Le schéma ne porte que la forme : les règles (jour 1-7, `from` < `to`,
 * nombre de plages, longueur de la note) sont dans `waitlistError`, que toute écriture appelle.
 */

/** Plage souhaitée : un jour de la semaine ISO (1 = lundi), de `from` à `to` ("HH:MM", `to` exclue). */
export const desiredSlotValidator = v.object({
    weekday: v.number(),
    from: v.string(),
    to: v.string(),
});

export type DesiredSlot = Infer<typeof desiredSlotValidator>;

/** Ce que le praticien saisit ; `since` est posé par le serveur. */
export const waitlistInputValidator = v.object({
    desiredSlots: v.array(desiredSlotValidator),
    /** Remarque libre (« préfère après l'école »). Peut toucher à la santé : jamais dans un log ni un e-mail. */
    note: v.optional(v.string()),
});

export type WaitlistInput = Infer<typeof waitlistInputValidator>;

export const waitlistValidator = v.object({
    /** Inscription sur la liste (ms) : la liste est triée du plus ancien au plus récent. */
    since: v.number(),
    desiredSlots: v.array(desiredSlotValidator),
    note: v.optional(v.string()),
});

export type Waitlist = Infer<typeof waitlistValidator>;

export const WAITLIST_MAX_SLOTS = 14;
export const WAITLIST_NOTE_MAX_LENGTH = 200;

/** Message d'erreur pour une entrée invalide, ou `null`. Partagé par le formulaire et le serveur. */
export function waitlistError(input: WaitlistInput): string | null {
    if (input.desiredSlots.length === 0) return "Ajoutez au moins un créneau souhaité";
    if (input.desiredSlots.length > WAITLIST_MAX_SLOTS) {
        return `${WAITLIST_MAX_SLOTS} créneaux souhaités au plus`;
    }
    for (const slot of input.desiredSlots) {
        if (!isWeekday(slot.weekday)) return "Jour de la semaine invalide";
        const label = WEEKDAY_LABELS[slot.weekday];
        if (!isValidTime(slot.from) || !isValidTime(slot.to)) return `${label} : heure invalide`;
        if (timeToMinutes(slot.to) <= timeToMinutes(slot.from)) {
            return `${label} : l'heure de fin doit suivre l'heure de début`;
        }
    }
    if ((input.note ?? "").length > WAITLIST_NOTE_MAX_LENGTH) {
        return `Remarque trop longue (${WAITLIST_NOTE_MAX_LENGTH} caractères au plus)`;
    }
    return null;
}

/** Plages triées par jour puis heure, note vide retirée : la forme écrite en base. */
export function normalizeWaitlistInput(input: WaitlistInput): WaitlistInput {
    const desiredSlots = [...input.desiredSlots].sort(
        (a, b) => a.weekday - b.weekday || a.from.localeCompare(b.from) || a.to.localeCompare(b.to),
    );
    return { desiredSlots, note: input.note?.trim() || undefined };
}

/**
 * La séance [time, time + duration[ du jour `date` tient-elle dans l'une des plages souhaitées ?
 * Une séance de mardi 10:00 (45 min) correspond à « mardi 09:00-12:00 », pas à « mardi 10:30-12:00 ».
 */
export function matchesDesiredSlots(
    desiredSlots: readonly DesiredSlot[],
    date: string,
    time: string,
    duration: number,
): boolean {
    const weekday = weekdayOf(date);
    const start = timeToMinutes(time);
    const end = start + duration;
    return desiredSlots.some(
        (slot) => slot.weekday === weekday && timeToMinutes(slot.from) <= start && end <= timeToMinutes(slot.to),
    );
}

/** « Mardi 09:00-12:00 ». */
export function formatDesiredSlot(slot: DesiredSlot): string {
    const label = isWeekday(slot.weekday) ? WEEKDAY_LABELS[slot.weekday] : "Jour inconnu";
    return `${label} ${slot.from}-${slot.to}`;
}
