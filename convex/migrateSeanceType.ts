import { internalQuery } from "./_generated/server";

// Step 5.3 (docs/upgrade-plan.md): narrowing of seances.type to the keys of PRICES.
// Internal: run from the CLI only, e.g. `npx convex run migrateSeanceType:auditSeanceTypes`.
// No backfill: the audit of 2026-12-12 found only valid types (dev: 54 séances, prod: none).

/** Distinct stored values of seances.type with their counts. Read-only, returns no patient data. */
export const auditSeanceTypes = internalQuery({
  args: {},
  handler: async (ctx) => {
    // A Map, not an object: Convex rejects non-ASCII field names ("Bilan d'évolution") in return values.
    const counts = new Map<string, number>();
    let total = 0;
    for await (const seance of ctx.db.query("seances")) {
      // JSON-encode so "", trailing spaces and case variants stay visible.
      const key = JSON.stringify(seance.type);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      total++;
    }
    return { total, types: [...counts].map(([type, count]) => ({ type, count })) };
  },
});
