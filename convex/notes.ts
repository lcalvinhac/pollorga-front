import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./lib/auth";

export const add = mutation({
  args: {
    text: v.string(),
    patientId: v.id("patients"),
    seanceId: v.id("seances"),
  },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "patients", args.patientId, userId);
    const seance = await getOwned(ctx, "seances", args.seanceId, userId);
    if (seance.patientId !== args.patientId) {
      throw new ConvexError("Introuvable");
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

export const get_seance_note = query({
  args: { seanceId: v.id("seances") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized!");
    return await ctx.db
      .query("notes")
      .filter((q) => q.and(q.eq(q.field("seanceId"), args.seanceId), q.eq(q.field("userId"), identity.subject)))
      .first();
  },
});

export const get_patient_notes = query({
  args: { patientId: v.id("patients") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized!");
    return await ctx.db
      .query("notes")
      .filter((q) => q.and(q.eq(q.field("patientId"), args.patientId), q.eq(q.field("userId"), identity.subject)))
      .collect();
  },
})

export const update = mutation({
  args: {
    id: v.id("notes"),
    text: v.string(),
  },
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
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "notes", args.id, userId);
    await ctx.db.delete(args.id);
  },
});
