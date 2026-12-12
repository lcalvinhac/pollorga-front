import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./lib/auth";
import { filterPatientsBySearch } from "./lib/search";
import { patientStatusValidator } from "./lib/patientStatus";
import { mutationWithTriggers } from "./lib/triggers";

export const get = query({
  args: { search: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const patients = await ctx.db
      .query("patients")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return filterPatientsBySearch(patients, args.search);
  },
});

export const get_by_id = query({
    args: { id: v.id("patients") },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        return await getOwned(ctx, "patients", args.id, userId);
    },
})

// La date de naissance est obligatoire : refuser une chaîne vide ou non analysable.
function assertValidDoB(DoB: string) {
    if (!DoB.trim() || Number.isNaN(new Date(DoB).getTime())) {
        throw new ConvexError("Date de naissance invalide");
    }
}

export const create = mutation({
    args: {
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        DoB: v.string(),
        directPayment: v.optional(v.boolean())
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidDoB(args.DoB);

        await ctx.db.insert("patients", {
            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            DoB: args.DoB,
            status: "pending",
            directPayment: args.directPayment || false,
            userId
        })
    }
});

// `mutationWithTriggers` obligatoire : le trigger "patients" supprime les séances du patient.
export const remove = mutationWithTriggers({
    args: {id: v.id("patients")},
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        await ctx.db.delete(args.id)
    }
})

export const update = mutation({
    args: {
        id: v.id("patients"),
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        DoB: v.string(),
        directPayment: v.boolean()
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        assertValidDoB(args.DoB);
        await ctx.db.patch(args.id, {
            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            DoB: args.DoB,
            directPayment: args.directPayment
        })
    }
})

export const updateStatus = mutation({
    args: {
        id: v.id("patients"),
        status: patientStatusValidator
    },
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        await ctx.db.patch(args.id, {
            status: args.status
        })
    }
});
