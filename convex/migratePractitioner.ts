import { ConvexError, v } from "convex/values";
import { internalMutation } from "./_generated/server";
import type { PractitionerFields } from "./lib/practitionerValidation";

// Step 12.1 (docs/upgrade-plan.md): the `practitioners` table is new, so no existing document
// needs a backfill. This creates the profile of the existing account from the identity that was
// hard-coded in lib/practitioner.ts before step 12.3 (PRACTITIONER, removed), so its invoices keep
// the same practitioner now that they read the profile. contactEmail takes the former
// PRACTITIONER.billingEmail value. Without a profile, invoice preview and send answer 409.
// Internal: run from the CLI only, e.g.
//   npx convex run migratePractitioner:createLegacyProfile '{"userId": "<Clerk subject>"}'
// Idempotent: an account that already has a profile is left unchanged. A userId that owns no
// patient is refused, so a mistyped subject or one from the wrong Clerk instance fails loudly.
// The values are copied here, not imported, because lib/practitioner.ts now holds only the
// sender address.
// Dev/Prod: to run after deploy; record the date and result here.

const LEGACY_PROFILE = {
  name: "Louis Pollart",
  profession: "Psychomotricien",
  contactEmail: "facturation@pollorga.org",
} as const satisfies PractitionerFields;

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
    const ownsData = await ctx.db
      .query("patients")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first();
    if (!ownsData) {
      throw new ConvexError(`Aucun patient pour ce userId : vérifier le subject Clerk (${userId})`);
    }
    await ctx.db.insert("practitioners", { userId, ...LEGACY_PROFILE });
    return "created";
  },
});
