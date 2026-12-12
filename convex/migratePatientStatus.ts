import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { isPatientStatus, type PatientStatus } from "./lib/patientStatus";

// Step 5.2 (docs/upgrade-plan.md): migration of patients.status to "pending" | "active" | "completed".
// Internal: run from the CLI only, e.g. `npx convex run migratePatientStatus:auditPatientStatuses`.
// Neither function returns patient data, only status values and counts.

const label = (status: string | undefined) =>
  status === undefined ? "<missing>" : JSON.stringify(status);

/** Distinct stored values of patients.status with their counts. Read-only. */
export const auditPatientStatuses = internalQuery({
  args: {},
  handler: async (ctx) => {
    const counts = new Map<string, number>();
    let total = 0;
    for await (const patient of ctx.db.query("patients")) {
      const key = label(patient.status as string | undefined);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      total++;
    }
    return { total, statuses: [...counts].map(([status, count]) => ({ status, count })) };
  },
});

/**
 * Rewrites every invalid status. A case or whitespace variant of a valid status
 * (" Completed") becomes that status; any other value becomes "active" if the patient
 * has a séance, else "pending" (same rule as the séance trigger in convex/lib/triggers.ts).
 * Dry run by default: pass `{"dryRun": false}` to write. Idempotent.
 */
export const backfillPatientStatus = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const changes = new Map<string, number>();
    // collect() first so patches do not interleave with the query iteration.
    const patients = await ctx.db.query("patients").collect();
    for (const patient of patients) {
      const stored = patient.status as string | undefined;
      if (isPatientStatus(stored)) continue;
      const normalized = stored?.trim().toLowerCase();
      let next: PatientStatus;
      if (isPatientStatus(normalized)) {
        next = normalized;
      } else {
        const hasSeance = await ctx.db
          .query("seances")
          .withIndex("by_patient_by_date", (q) => q.eq("patientId", patient._id))
          .first();
        next = hasSeance ? "active" : "pending";
      }
      if (!dryRun) await ctx.db.patch(patient._id, { status: next });
      const key = `${label(stored)} -> ${next}`;
      changes.set(key, (changes.get(key) ?? 0) + 1);
    }
    return {
      dryRun,
      total: patients.length,
      changes: [...changes].map(([change, count]) => ({ change, count })),
    };
  },
});
