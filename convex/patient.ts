import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { Triggers } from "convex-helpers/server/triggers";
import type { DataModel } from "./_generated/dataModel";
import { customCtx, customMutation } from "convex-helpers/server/customFunctions";
import { getOwned, requireUserId } from "./lib/auth";
import { patientStatusValidator } from "./lib/patientStatus";

const triggers = new Triggers<DataModel>();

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
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new Error("Unauthorized!")
        }
        assertValidDoB(args.DoB);

        await ctx.db.insert("patients", {
            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            DoB: args.DoB,
            status: "pending",
            directPayment: args.directPayment || false,
            userId: identity.subject
        })
    }
});

triggers.register("patients", async (ctx, change) => {
    if (change.operation === "delete") {
      for await (const seance of ctx.db.query("seances")
        .filter((q) => q.eq(q.field("patientId"), change.id))) {
        await ctx.db.delete(seance._id);
      }
    } else if (change.operation === "insert") {
      // When a new patient is created, ensure status is pending
      const patient = change.newDoc;
      if (!patient.status) {
        await ctx.db.patch(patient._id, { status: "pending" });
      }
    }
  });

export const customRemove = customMutation(mutation, customCtx(triggers.wrapDB))
export const remove = customRemove({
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