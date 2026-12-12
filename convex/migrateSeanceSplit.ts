import { internalQuery, type DatabaseReader } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { splitTwinId } from "./lib/split";

// Step 5.5 (docs/upgrade-plan.md): isSplitted / parentSeanceId / childSeanceId -> one `split` field.
// Internal: run from the CLI only, e.g. `npx convex run migrateSeanceSplit:auditSeanceSplits`.
// Returns no patient data, only categories and counts.
// Dev, 2026-12-12: 57 séances (53 isSplitted: false without link, 2 pairs linked both ways,
// 0 skipped), backfilled. Prod: 0 séances. Deploy 2 removed the legacy fields from the schema,
// so the backfill (backfillSeanceSplit, commit f1ee4c0) had nothing left to do and was removed.
// The audit stays as a consistency check of the split links.

/** Category of one séance: not split, a consistent half, or a broken link. */
async function splitCategory(db: DatabaseReader, seance: Doc<"seances">): Promise<string> {
  const split = seance.split;
  if (!split) return "not split";
  // splitTwinId is defined whenever split is.
  const twin = await db.get(splitTwinId(split)!);
  if (!twin || twin.userId !== seance.userId) return `orphan ${split.role}`;
  const back = twin.split;
  if (!back || back.role === split.role || splitTwinId(back) !== seance._id) {
    return `${split.role} not linked back by its twin`;
  }
  return split.role;
}

/** Séances per split category, with counts. Read-only. Anything but "not split", "original" and "part" is a broken link. */
export const auditSeanceSplits = internalQuery({
  args: {},
  handler: async (ctx) => {
    const counts = new Map<string, number>();
    let total = 0;
    for await (const seance of ctx.db.query("seances")) {
      const key = await splitCategory(ctx.db, seance);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      total++;
    }
    return {
      total,
      categories: [...counts].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
    };
  },
});
