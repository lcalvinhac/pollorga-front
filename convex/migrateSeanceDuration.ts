import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

// Step 5.4 (docs/upgrade-plan.md): migration of seances.duration from a string to a number of minutes.
// Internal: run from the CLI only, e.g. `npx convex run migrateSeanceDuration:auditSeanceDurations`.
// Returns no patient data, only duration values and counts.
// Dev, 2026-12-12: 54 séances, all positive-integer strings ("30" x44, "150" x7, "45" x2, "120" x1),
// backfilled to numbers. Prod: backfilled before deploy 2, which narrows the schema to v.number().
// Since deploy 2 the backfill can find nothing to convert; kept with the audit as a record.

const POSITIVE_INTEGER = /^\d+$/;

const label = (duration: unknown) => (duration === undefined ? "<missing>" : JSON.stringify(duration));

/** Stored duration -> minutes, or null if it is not a positive integer. A padded string (" 30 ") counts. */
function storedMinutes(stored: unknown): number | null {
  if (typeof stored === "number") return Number.isInteger(stored) && stored > 0 ? stored : null;
  if (typeof stored !== "string") return null;
  const trimmed = stored.trim();
  return POSITIVE_INTEGER.test(trimmed) && Number(trimmed) > 0 ? Number(trimmed) : null;
}

/** Distinct stored values of seances.duration with their counts. Read-only. */
export const auditSeanceDurations = internalQuery({
  args: {},
  handler: async (ctx) => {
    const counts = new Map<string, number>();
    let total = 0;
    let invalid = 0;
    for await (const seance of ctx.db.query("seances")) {
      const stored: unknown = seance.duration;
      // JSON-encode so "", " 30", "30min" and numbers (30 vs "30") stay distinguishable.
      const key = label(stored);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      // Same rule as the backfill: `invalid` counts exactly what it would skip.
      if (storedMinutes(stored) === null) invalid++;
      total++;
    }
    return {
      total,
      invalid,
      durations: [...counts]
        .map(([duration, count]) => ({ duration, count }))
        .sort((a, b) => b.count - a.count),
    };
  },
});

/**
 * Converts every string duration that is a positive integer (" 30 " included) to a number.
 * Any other value is reported in `skipped` and left untouched: decide case by case.
 * Dry run by default: pass `{"dryRun": false}` to write. Idempotent.
 */
export const backfillSeanceDuration = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const changes = new Map<string, number>();
    const skipped = new Map<string, number>();
    let alreadyNumber = 0;
    // collect() first so patches do not interleave with the query iteration.
    const seances = await ctx.db.query("seances").collect();
    for (const seance of seances) {
      const stored: unknown = seance.duration;
      const next = storedMinutes(stored);
      if (next === null) {
        const key = label(stored);
        skipped.set(key, (skipped.get(key) ?? 0) + 1);
        continue;
      }
      if (typeof stored === "number") {
        alreadyNumber++;
        continue;
      }
      if (!dryRun) await ctx.db.patch(seance._id, { duration: next });
      const key = `${label(stored)} -> ${next}`;
      changes.set(key, (changes.get(key) ?? 0) + 1);
    }
    return {
      dryRun,
      total: seances.length,
      alreadyNumber,
      changes: [...changes].map(([change, count]) => ({ change, count })),
      skipped: [...skipped].map(([duration, count]) => ({ duration, count })),
    };
  },
});
