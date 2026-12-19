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

// Échoue à la compilation si la liste et le validateur divergent.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AssertTrue<T extends true> = T;
export type AttendancesListMatches = AssertTrue<Equals<Attendance, (typeof ATTENDANCES)[number]>>;
