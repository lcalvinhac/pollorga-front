import { internalMutation } from "./_generated/server";

// One-off migrations kept as an example (see CLAUDE.md). They are internal:
// not callable from the client, only from the Convex dashboard or CLI
// (`npx convex run migrateUserId:migratePatients`).

// Set this to the userId you want to assign to legacy records
const DEFAULT_USER_ID = process.env.DEFAULT_USER_ID || "legacy-user-id";

export const migratePatients = internalMutation({
  args: {},
  handler: async (ctx) => {
    const patients = await ctx.db.query("patients").collect();
    for (const patient of patients) {
      if (!patient.userId) {
        await ctx.db.patch(patient._id, { userId: DEFAULT_USER_ID });
      }
    }
    return "Patients migration complete";
  },
});

export const migrateSeances = internalMutation({
  args: {},
  handler: async (ctx) => {
    const seances = await ctx.db.query("seances").collect();
    for (const seance of seances) {
      if (!seance.userId) {
        await ctx.db.patch(seance._id, { userId: DEFAULT_USER_ID });
      }
    }
    return "Seances migration complete";
  },
});

export const migrateNotes = internalMutation({
  args: {},
  handler: async (ctx) => {
    const notes = await ctx.db.query("notes").collect();
    for (const note of notes) {
      if (!note.userId) {
        await ctx.db.patch(note._id, { userId: DEFAULT_USER_ID });
      }
    }
    return "Notes migration complete";
  },
});