import { v, type Infer } from "convex/values";

/**
 * Statuts possibles d'un patient (étape 5.2 de docs/upgrade-plan.md).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const PATIENT_STATUSES = ["pending", "active", "completed"] as const;

export const patientStatusValidator = v.union(
    v.literal("pending"),
    v.literal("active"),
    v.literal("completed"),
);

export type PatientStatus = Infer<typeof patientStatusValidator>;

export function isPatientStatus(value: unknown): value is PatientStatus {
    return typeof value === "string" && (PATIENT_STATUSES as readonly string[]).includes(value);
}
