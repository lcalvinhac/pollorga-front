import { v } from "convex/values";
import { query } from "./_generated/server"

export const get = query({
  args: { search: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized!");
    const patients = await ctx.db.query("patients").filter((q) => q.eq(q.field("userId"), identity.subject)).collect();

    if (args.search === "") {
      return patients;
    }

    return patients.filter((patient) =>
      patient.firstName.toLowerCase().includes(args.search.toLowerCase())
    );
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
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) throw new Error("Unauthorized!")

        try {
            const patientInfo = await ctx.db.get(args.id)
            return patientInfo
        } catch (error) {
            throw new Error("Le patient n'existe pas")
        }
    },
})