import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getOwned, NOT_FOUND, requireUserId } from "./lib/auth";
import { doc } from "convex-helpers/validators";
import schema from "./schema";

export const add = mutation({
  args: {
    text: v.string(),
    patientId: v.id("patients"),
    seanceId: v.id("seances"),
  },
  returns: v.id("notes"),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "patients", args.patientId, userId);
    const seance = await getOwned(ctx, "seances", args.seanceId, userId);
    if (seance.patientId !== args.patientId) {
      throw new ConvexError(NOT_FOUND.seances);
    }
    const noteId = await ctx.db.insert("notes", {
      text: args.text,
      patientId: args.patientId,
      seanceId: args.seanceId,
      userId,
    });
    return noteId;
  },
});

export const get_patient_notes = query({
  args: { patientId: v.id("patients") },
  returns: v.array(
    v.object({
      ...doc(schema, "notes").fields,
      seanceDate: v.union(v.string(), v.null()),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const notes = await ctx.db
      .query("notes")
      .withIndex("by_user_patient", (q) => q.eq("userId", userId).eq("patientId", args.patientId))
      .collect();
    // La date de la séance accompagne chaque note : le client n'a plus à charger
    // toutes les séances du patient pour la retrouver (P5).
    return await Promise.all(
      notes.map(async (note) => {
        const seance = await ctx.db.get(note.seanceId);
        return {
          ...note,
          seanceDate: seance && seance.userId === userId ? seance.date : null,
        };
      }),
    );
  },
})

export const update = mutation({
  args: {
    id: v.id("notes"),
    text: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "notes", args.id, userId);
    await ctx.db.patch(args.id, { text: args.text });
  },
});

export const remove = mutation({
  args: {
    id: v.id("notes"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "notes", args.id, userId);
    await ctx.db.delete(args.id);
  },
});
