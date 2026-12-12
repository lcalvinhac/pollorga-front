import { v } from "convex/values";
import { query } from "./_generated/server"
import { getOwned, requireUserId } from "./lib/auth";
import { filterPatientsBySearch } from "./lib/search";

export const get = query({
  args: { search: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const patients = await ctx.db.query("patients").filter((q) => q.eq(q.field("userId"), userId)).collect();

    return filterPatientsBySearch(patients, args.search);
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
