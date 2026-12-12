import { v } from "convex/values";
import { internalMutation, internalQuery, type DatabaseReader } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

// Step 8.4 (docs/upgrade-plan.md): cleanup for S13. Deletes the notes whose séance was
// deleted before the "seances" delete trigger (convex/lib/triggers.ts) started deleting
// notes, and the notes whose patient is missing.
// Notes whose séance or patient exists but belongs to another userId are only reported:
// they are real notes with a userId left over from older data (e.g. migrateUserId.ts),
// to re-tag in a separate migration once someone has looked at them, never to delete here.
// Internal: run from the CLI only, in this order:
//   npx convex run migrateOrphanNotes:auditOrphanNotes
//   npx convex run migrateOrphanNotes:deleteOrphanNotes             (dry run)
//   npx convex run migrateOrphanNotes:deleteOrphanNotes '{"dryRun": false, "expected": N}'
// where N is the `deletable` count of the dry run.
// Reads every note plus 2 documents per note in one transaction: paginate if the audit
// fails on the read limits.
// Returns no patient data, only categories and counts.
// Dev: not run yet (record the counts here).
// Prod: not run yet (record the counts here).

const DELETABLE_REASONS = new Set(["missing séance", "missing patient"]);

/**
 * Why a note is an orphan, or null if its séance and its patient exist and belong to its
 * user. The séance is checked first: a note whose séance and patient are both gone counts
 * as "missing séance".
 */
async function orphanReason(db: DatabaseReader, note: Doc<"notes">): Promise<string | null> {
  const seance = await db.get(note.seanceId);
  if (!seance) return "missing séance";
  if (seance.userId !== note.userId) return "séance of another user";
  const patient = await db.get(note.patientId);
  if (!patient) return "missing patient";
  if (patient.userId !== note.userId) return "patient of another user";
  return null;
}

async function countOrphans(db: DatabaseReader) {
  const counts = new Map<string, number>();
  const deletable: Id<"notes">[] = [];
  let total = 0;
  let orphans = 0;
  for await (const note of db.query("notes")) {
    total++;
    const reason = await orphanReason(db, note);
    if (reason === null) continue;
    orphans++;
    if (DELETABLE_REASONS.has(reason)) deletable.push(note._id);
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return {
    deletable,
    summary: {
      total,
      orphans,
      deletable: deletable.length,
      // A list, not an object: Convex rejects non-ASCII field names ("séance") in return values.
      reasons: [...counts].map(([reason, count]) => ({
        reason,
        count,
        deletable: DELETABLE_REASONS.has(reason),
      })),
    },
  };
}

/** Number of notes, of orphan notes, of deletable orphans, and orphans per reason. Read-only. */
export const auditOrphanNotes = internalQuery({
  args: {},
  handler: async (ctx) => (await countOrphans(ctx.db)).summary,
});

/**
 * Deletes the orphan notes whose séance or patient is missing. Dry run unless called with
 * `dryRun: false`, which also requires `expected`, the `deletable` count of the dry run:
 * if the count changed since, nothing is deleted. Returns the audit counts (taken before
 * deletion), plus `dryRun` and `deleted`.
 */
export const deleteOrphanNotes = internalMutation({
  args: { dryRun: v.optional(v.boolean()), expected: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const { deletable, summary } = await countOrphans(ctx.db);
    if (!dryRun) {
      if (args.expected !== deletable.length) {
        throw new Error(
          `Expected ${args.expected ?? "(missing)"} deletable notes, found ${deletable.length}: run the dry run again.`
        );
      }
      for (const id of deletable) {
        await ctx.db.delete(id);
      }
    }
    return { dryRun, deleted: dryRun ? 0 : deletable.length, ...summary };
  },
});
