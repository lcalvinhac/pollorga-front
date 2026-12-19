import { v } from "convex/values";
import { internalMutation, internalQuery, type DatabaseReader } from "./_generated/server";
import { defaultTariffs } from "./lib/tariffs";

// Step F2.1 (docs/feature-proposals.md): the `tariffs` table is new. Every account that has
// patients gets the current PRICES (lib/pricing.ts) as its tariff rows: 4 rows today (Bilan,
// Bilan d'évolution, Suivi 30, Suivi 45), so its billing is unchanged when F2.2 reads the table.
// Internal: run from the CLI only, e.g.
//   npx convex run migrateTariffs:auditTariffs
//   npx convex run migrateTariffs:backfillTariffs                      (dry run)
//   npx convex run migrateTariffs:backfillTariffs '{"dryRun": false}'  (writes)
// Returns no patient data, only Clerk subjects and counts.
// Dev/Prod: to run after deploy; record the date and result here.

/** Distinct userIds that own at least one patient, in a stable order. */
async function accountsWithPatients(db: DatabaseReader): Promise<string[]> {
  const userIds = new Set<string>();
  for await (const patient of db.query("patients")) {
    userIds.add(patient.userId);
  }
  return [...userIds].sort();
}

async function tariffCount(db: DatabaseReader, userId: string): Promise<number> {
  const rows = await db
    .query("tariffs")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  return rows.length;
}

/** Accounts with patients and their number of tariff rows; `withoutTariffs` lists those with none. Read-only. */
export const auditTariffs = internalQuery({
  args: {},
  handler: async (ctx) => {
    const accounts = [];
    for (const userId of await accountsWithPatients(ctx.db)) {
      accounts.push({ userId, tariffs: await tariffCount(ctx.db, userId) });
    }
    return {
      accounts: accounts.length,
      expectedRowsPerAccount: defaultTariffs().length,
      withoutTariffs: accounts.filter((account) => account.tariffs === 0).map((account) => account.userId),
      rows: accounts,
    };
  },
});

/**
 * Writes the default tariffs (PRICES) for up to `batchSize` accounts that have patients and no
 * tariff row yet. An account with at least one row is left unchanged, so it is idempotent: run
 * it again until `remaining` is 0. Dry run by default: pass `{"dryRun": false}` to write.
 */
export const backfillTariffs = internalMutation({
  args: { dryRun: v.optional(v.boolean()), batchSize: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const batchSize = Math.max(1, Math.floor(args.batchSize ?? 20));
    const rows = defaultTariffs();

    const pending: string[] = [];
    for (const userId of await accountsWithPatients(ctx.db)) {
      if ((await tariffCount(ctx.db, userId)) === 0) pending.push(userId);
    }
    const batch = pending.slice(0, batchSize);
    if (!dryRun) {
      for (const userId of batch) {
        for (const row of rows) {
          await ctx.db.insert("tariffs", { userId, ...row });
        }
      }
    }
    return {
      dryRun,
      rowsPerAccount: rows.length,
      backfilled: batch,
      remaining: pending.length - batch.length,
    };
  },
});
