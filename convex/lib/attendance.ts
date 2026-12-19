import { v, type Infer } from "convex/values";

/**
 * Présence à une séance (étape F1.1 de docs/feature-proposals.md). Champ absent : séance
 * prévue ou effectuée sans statut explicite.
 * - "done" : séance effectuée.
 * - "cancelled" : séance annulée.
 * - "missed" : absence non excusée.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Il n'importe que `convex/values`, il peut donc être importé côté client.
 */
export const ATTENDANCES = ["done", "cancelled", "missed"] as const;

export const attendanceValidator = v.union(
    v.literal("done"),
    v.literal("cancelled"),
    v.literal("missed"),
);

export type Attendance = Infer<typeof attendanceValidator>;

export function isAttendance(value: unknown): value is Attendance {
    return typeof value === "string" && (ATTENDANCES as readonly string[]).includes(value);
}

/** Une séance annulée libère son créneau (étape F1.2) : les autres statuts l'occupent. */
export function occupiesSlot(attendance: Attendance | undefined): boolean {
    return attendance !== "cancelled";
}

/**
 * Règle de facturation (étape F1.2) : une séance annulée n'est jamais facturée ; une absence
 * non excusée l'est seulement si le praticien l'a choisi (`practitioners.billMissedSeances`).
 * Utilisée par get_monthly_billing, la page de facturation du patient et /api/generate-invoice.
 */
export function isBillableAttendance(attendance: Attendance | undefined, billMissedSeances: boolean): boolean {
    if (attendance === "cancelled") return false;
    if (attendance === "missed") return billMissedSeances;
    return true;
}

// Échoue à la compilation si la liste et le validateur divergent.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AssertTrue<T extends true> = T;
export type AttendancesListMatches = AssertTrue<Equals<Attendance, (typeof ATTENDANCES)[number]>>;
