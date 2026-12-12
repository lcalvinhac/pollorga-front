import { internalMutation } from "./_generated/server";
import { isPatientStatus } from "./lib/patientStatus";

// Step 5.2 (docs/upgrade-plan.md): migration of patients.status to "pending" | "active" | "completed".
// Internal: run from the CLI only, e.g. `npx convex run migratePatientStatus:auditPatientStatuses`.
// Neither function returns patient data, only status values and counts.

const label = (status: string | undefined) =>
  status === undefined ? "<missing>" : JSON.stringify(status);

/** Distinct stored values of patients.status with their counts. Performs no writes. */
export const auditPatientStatuses = internalMutation({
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
 * Rewrites every invalid status: "active" if the patient has a séance, else "pending"
 * (same rule as the séance trigger in convex/seance.ts). Idempotent.
 */
export const backfillPatientStatus = internalMutation({
  args: {},
  handler: async (ctx) => {
    const patched = new Map<string, number>();
    // collect() first so patches do not interleave with the query iteration.
    const patients = await ctx.db.query("patients").collect();
    for (const patient of patients) {
      if (isPatientStatus(patient.status)) continue;
      const hasSeance = await ctx.db
        .query("seances")
        .withIndex("by_patient_by_date", (q) => q.eq("patientId", patient._id))
        .first();
      await ctx.db.patch(patient._id, { status: hasSeance ? "active" : "pending" });
      const key = label(patient.status as string | undefined);
      patched.set(key, (patched.get(key) ?? 0) + 1);
    }
    return { patched: [...patched].map(([from, count]) => ({ from, count })) };
  },
});
