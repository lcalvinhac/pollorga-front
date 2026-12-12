import { v } from "convex/values";
import { query } from "./_generated/server"
import { getOwned, requireUserId } from "./lib/auth";

export const get = query({
  args: { search: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized!");
    const patients = await ctx.db.query("patients").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();

    const search = args.search.trim().toLowerCase();
    if (search === "") {
      return patients;
    }

    return patients.filter((patient) => {
      const firstName = patient.firstName.toLowerCase();
      const lastName = patient.lastName.toLowerCase();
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
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized!");
    const patients = await ctx.db.query("patients").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();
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
