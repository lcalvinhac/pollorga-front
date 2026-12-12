import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireUserId } from "./lib/auth";
import { isValidDate } from "@/lib/time";
import { doc } from "convex-helpers/validators";
import schema from "./schema";

/**
 * Séances de l'agenda entre `from` et `to` (YYYY-MM-DD, inclus), avec le nom du patient
 * et la note de chaque séance. Une seule query pour la semaine au lieu de
 * 1 query par jour + 2 par séance (P3).
 */
export const week = query({
  args: { from: v.string(), to: v.string() },
  returns: v.array(
    v.object({
      ...doc(schema, "seances").fields,
      patient: v.union(v.object({ firstName: v.string(), lastName: v.string() }), v.null()),
      note: v.union(v.object({ _id: v.id("notes"), text: v.string() }), v.null()),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    if (!isValidDate(args.from) || !isValidDate(args.to) || args.from > args.to) {
      throw new ConvexError("Période invalide");
    }

    const seances = await ctx.db
      .query("seances")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", userId).gte("date", args.from).lte("date", args.to),
      )
      .collect();

    const patients = new Map<Id<"patients">, Pick<Doc<"patients">, "firstName" | "lastName"> | null>();
    for (const seance of seances) {
      if (patients.has(seance.patientId)) continue;
      const patient = await ctx.db.get(seance.patientId);
      patients.set(
        seance.patientId,
        patient && patient.userId === userId
          ? { firstName: patient.firstName, lastName: patient.lastName }
          : null,
      );
    }

    return await Promise.all(
      seances.map(async (seance) => {
        const note = await ctx.db
          .query("notes")
          .withIndex("by_seance", (q) => q.eq("seanceId", seance._id))
          .filter((q) => q.eq(q.field("userId"), userId))
          .first();
        return {
          ...seance,
          patient: patients.get(seance.patientId) ?? null,
          note: note ? { _id: note._id, text: note.text } : null,
        };
      }),
    );
  },
});
