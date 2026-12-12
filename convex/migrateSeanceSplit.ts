import { v } from "convex/values";
import { internalMutation, internalQuery, type DatabaseReader } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { seanceSplit, splitTwinId, type SeanceSplit } from "./lib/split";

// Step 5.5 (docs/upgrade-plan.md): isSplitted / parentSeanceId / childSeanceId -> one `split` field.
// Internal: run from the CLI only, e.g. `npx convex run migrateSeanceSplit:auditSeanceSplits`.
// Returns no patient data, only categories and counts.

type Plan =
  | { kind: "clean" } // no legacy field left: nothing to do
  | { kind: "unset" } // isSplitted: false, no link: drop the field
  | { kind: "convert"; split: SeanceSplit } // valid link, confirmed by the twin
  | { kind: "skip"; reason: string }; // left untouched, decide case by case

const hasLegacy = (s: Doc<"seances">) =>
  s.isSplitted !== undefined || s.parentSeanceId !== undefined || s.childSeanceId !== undefined;

/** One rule for the audit and the backfill: what the backfill would do with this séance. */
async function planFor(db: DatabaseReader, seance: Doc<"seances">): Promise<Plan> {
  if (!hasLegacy(seance)) return { kind: "clean" };
  if (seance.split) return { kind: "skip", reason: "split and legacy fields both set" };
  if (seance.parentSeanceId && seance.childSeanceId) return { kind: "skip", reason: "both links" };

  const split = seanceSplit(seance);
  if (!split) {
    return seance.isSplitted ? { kind: "skip", reason: "isSplitted without link" } : { kind: "unset" };
  }
  if (seance.isSplitted !== true) return { kind: "skip", reason: "link without isSplitted" };

  // splitTwinId is defined whenever split is.
  const twin = await db.get(splitTwinId(split)!);
  if (!twin || twin.userId !== seance.userId) return { kind: "skip", reason: `orphan ${split.role}` };
  const back = seanceSplit(twin);
  if (!back || back.role === split.role || splitTwinId(back) !== seance._id) {
    return { kind: "skip", reason: `${split.role} not linked back by its twin` };
  }
  return { kind: "convert", split };
}

const planLabel = (plan: Plan) =>
  plan.kind === "convert" ? `convert ${plan.split.role}` : plan.kind === "skip" ? `skip: ${plan.reason}` : plan.kind;

function bump(counts: Map<string, number>, key: string) {
  counts.set(key, (counts.get(key) ?? 0) + 1);
}

/** What the backfill would do, per category, with counts. Read-only. */
export const auditSeanceSplits = internalQuery({
  args: {},
  handler: async (ctx) => {
    const counts = new Map<string, number>();
    let total = 0;
    let withSplit = 0;
    for await (const seance of ctx.db.query("seances")) {
      bump(counts, planLabel(await planFor(ctx.db, seance)));
      if (seance.split) withSplit++;
      total++;
    }
    return {
      total,
      withSplit,
      plans: [...counts].map(([plan, count]) => ({ plan, count })).sort((a, b) => b.count - a.count),
    };
  },
});

/**
 * Writes `split` from the legacy link and removes isSplitted / parentSeanceId / childSeanceId.
 * Orphans and inconsistent séances are reported in `skipped` and left untouched.
 * Dry run by default: pass `{"dryRun": false}` to write. Idempotent.
 */
export const backfillSeanceSplit = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const changes = new Map<string, number>();
    const skipped = new Map<string, number>();
    // collect() and plan every séance before writing: a twin's plan reads the legacy fields
    // of this séance, so patching during the loop would turn its twin into an "orphan".
    const seances = await ctx.db.query("seances").collect();
    const plans = await Promise.all(seances.map(async (seance) => [seance, await planFor(ctx.db, seance)] as const));
    let clean = 0;
    for (const [seance, plan] of plans) {
      const legacyUnset = { isSplitted: undefined, parentSeanceId: undefined, childSeanceId: undefined };
      switch (plan.kind) {
        case "clean":
          clean++;
          break;
        case "skip":
          bump(skipped, plan.reason);
          break;
        case "unset":
          if (!dryRun) await ctx.db.patch(seance._id, legacyUnset);
          bump(changes, planLabel(plan));
          break;
        case "convert":
          if (!dryRun) await ctx.db.patch(seance._id, { split: plan.split, ...legacyUnset });
          bump(changes, planLabel(plan));
          break;
      }
    }
    return {
      dryRun,
      total: seances.length,
      clean,
      changes: [...changes].map(([change, count]) => ({ change, count })),
      skipped: [...skipped].map(([reason, count]) => ({ reason, count })),
    };
  },
});
