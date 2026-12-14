import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./lib/auth";
import { filterPatientsBySearch } from "./lib/search";
import { patientStatusValidator } from "./lib/patientStatus";
import { validatePatientFields } from "./lib/patientValidation";
import { mutationWithTriggers } from "./lib/triggers";
import { doc } from "convex-helpers/validators";
import schema from "./schema";

const patientDoc = doc(schema, "patients");

export const get = query({
  args: { search: v.string() },
  returns: v.array(patientDoc),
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
    returns: patientDoc,
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        return await getOwned(ctx, "patients", args.id, userId);
    },
})

/**
 * Patient d'une route `[patientId]` : l'id vient de l'URL et peut être mal formé.
 * Un id invalide, un patient absent et un patient d'un autre compte renvoient tous `null`
 * (même réponse, pour ne pas révéler l'existence d'un id) : la page affiche
 * « Patient introuvable » sans passer par l'error boundary ni logger d'erreur.
 */
export const find_by_route_id = query({
    args: { id: v.string() },
    returns: v.union(patientDoc, v.null()),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const id = ctx.db.normalizeId("patients", args.id);
        const patient = id ? await ctx.db.get(id) : null;
        return patient && patient.userId === userId ? patient : null;
    },
})

// La date de naissance est obligatoire : refuser une chaîne vide ou non analysable.
function assertValidDoB(DoB: string) {
    if (!DoB.trim() || Number.isNaN(new Date(DoB).getTime())) {
        throw new ConvexError("Date de naissance invalide");
    }
}

// Nom non vide, email bien formé, aucun des trois trop long : refuser avec le message affiché sous le champ.
function assertValidNameAndEmail(fields: { firstName: string; lastName: string; email: string }) {
    const errors = validatePatientFields(fields);
    const message = errors.firstName ?? errors.lastName ?? errors.email;
    if (message) {
        throw new ConvexError(message);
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
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidDoB(args.DoB);
        assertValidNameAndEmail(args);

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
    returns: v.null(),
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
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        assertValidDoB(args.DoB);
        assertValidNameAndEmail(args);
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
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        await ctx.db.patch(args.id, {
            status: args.status
        })
    }
});
