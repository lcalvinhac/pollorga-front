import { v } from "convex/values";
import { query } from "./_generated/server"
import { getOwned, requireUserId } from "./lib/auth";

/** Normalise un texte pour la recherche : sans accents, espaces réduits, en minuscules. */
const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

export const get = query({
  args: { search: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const patients = await ctx.db.query("patients").filter((q) => q.eq(q.field("userId"), userId)).collect();

    const search = normalize(args.search);
    if (search === "") {
      return patients;
    }

    return patients.filter((patient) => {
      const firstName = normalize(patient.firstName);
      const lastName = normalize(patient.lastName);
      return (
        firstName.includes(search) ||
        lastName.includes(search) ||
        `${firstName} ${lastName}`.includes(search) ||
        `${lastName} ${firstName}`.includes(search)
      );
    });
  },
});

export const get_all = query({
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const patients = await ctx.db.query("patients").filter((q) => q.eq(q.field("userId"), userId)).collect();
    return patients;
  },
});

export const get_by_id = query({
    args: { id: v.id("patients") },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        return await getOwned(ctx, "patients", args.id, userId);
    },
})
