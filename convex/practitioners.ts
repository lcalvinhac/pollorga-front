import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { validatePractitionerFields } from "./lib/practitionerValidation";
import { doc } from "convex-helpers/validators";
import schema from "./schema";

// Profil du praticien connecté (étape 12.1). Chaque compte ne lit et n'écrit que le sien :
// le `userId` vient toujours de l'identité, jamais des arguments.

/** Le profil de l'utilisateur connecté, ou `null` s'il ne l'a pas encore rempli. */
export const get = query({
  args: {},
  returns: v.union(doc(schema, "practitioners"), v.null()),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    return await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
  },
});

/** Crée ou met à jour le profil de l'utilisateur connecté. */
export const upsert = mutation({
  args: {
    name: v.string(),
    profession: v.string(),
    contactEmail: v.string(),
  },
  returns: v.id("practitioners"),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const fields = {
      name: args.name.trim(),
      profession: args.profession.trim(),
      contactEmail: args.contactEmail.trim(),
    };
    const errors = validatePractitionerFields(fields);
    const message = errors.name ?? errors.profession ?? errors.contactEmail;
    if (message) {
      throw new ConvexError(message);
    }

    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, fields);
      return existing._id;
    }
    return await ctx.db.insert("practitioners", { userId, ...fields });
  },
});
