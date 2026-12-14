import { ConvexError, v } from "convex/values";
import { internalMutation } from "./_generated/server";

// Step 12.1 (docs/upgrade-plan.md): the `practitioners` table is new, so no existing document
// needs a backfill. This creates the profile of the account that used the hard-coded identity
// of lib/practitioner.ts, so its invoices keep the same practitioner once step 12.3 reads the
// profile. Internal: run from the CLI only, e.g.
//   npx convex run migratePractitioner:createLegacyProfile '{"userId": "<Clerk subject>"}'
// Idempotent: an account that already has a profile is left unchanged.
// The values are copied here, not imported, because step 12.3 reduces lib/practitioner.ts
// to the sender address.
// Dev: not run yet. Prod: not run yet.

const LEGACY_PROFILE = {
  name: "Louis Pollart",
  profession: "Psychomotricien",
  contactEmail: "facturation@pollorga.org",
} as const;

export const createLegacyProfile = internalMutation({
  args: { userId: v.string() },
  returns: v.union(v.literal("created"), v.literal("already exists")),
  handler: async (ctx, args) => {
    const userId = args.userId.trim();
    if (!userId) {
      throw new ConvexError("userId vide");
    }
    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (existing) {
      return "already exists";
    }
    await ctx.db.insert("practitioners", { userId, ...LEGACY_PROFILE });
    return "created";
  },
});
