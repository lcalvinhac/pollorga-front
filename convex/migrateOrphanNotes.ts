import { v } from "convex/values";
import { internalMutation, internalQuery, type DatabaseReader } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";

// Step 8.4 (docs/upgrade-plan.md): notes left behind by séances deleted before the
// "seances" delete trigger (convex/lib/triggers.ts) removed them. Fixes S13.
// Internal: run from the CLI only, e.g. `npx convex run migrateOrphanNotes:auditOrphanNotes`,
// then `npx convex run migrateOrphanNotes:deleteOrphanNotes '{"dryRun": false}'`.
// Returns no patient data, only categories and counts.
// Dev: not run yet (record the counts here).
// Prod: not run yet (record the counts here).

/** Why a note is an orphan, or null if its séance and its patient exist and belong to its user. */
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
  const orphans: Id<"notes">[] = [];
  let total = 0;
  for await (const note of db.query("notes")) {
    total++;
    const reason = await orphanReason(db, note);
    if (reason === null) continue;
    orphans.push(note._id);
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return {
    orphans,
    summary: {
      total,
      orphans: orphans.length,
      // A list, not an object: Convex rejects non-ASCII field names ("séance") in return values.
      reasons: [...counts].map(([reason, count]) => ({ reason, count })),
    },
  };
}

/** Number of notes, of orphan notes, and orphans per reason. Read-only. */
export const auditOrphanNotes = internalQuery({
  args: {},
  handler: async (ctx) => (await countOrphans(ctx.db)).summary,
});

/** Deletes the orphan notes. Dry run unless called with `dryRun: false`. Returns the same counts as the audit. */
export const deleteOrphanNotes = internalMutation({
  args: { dryRun: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const dryRun = args.dryRun ?? true;
    const { orphans, summary } = await countOrphans(ctx.db);
    if (!dryRun) {
      for (const id of orphans) {
        await ctx.db.delete(id);
      }
    }
    return { dryRun, deleted: dryRun ? 0 : orphans.length, ...summary };
  },
});
