import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getOwned, requireUserId } from "./lib/auth";
import { filterPatientsBySearch } from "./lib/search";
import { patientStatusValidator } from "./lib/patientStatus";
import {
  normalizePatientRecordFields,
  validatePatientFields,
  validatePatientRecordFields,
} from "./lib/patientValidation";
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

// Étape F1.3 : champs facultatifs du dossier, acceptés par `create` et `update`.
const recordArgs = {
    phone: v.optional(v.string()),
    address: v.optional(v.string()),
    referrer: v.optional(v.string()),
    reason: v.optional(v.string()),
    guardian: v.optional(v.object({
        name: v.string(),
        relation: v.string(),
        email: v.optional(v.string()),
        phone: v.optional(v.string()),
    })),
};

type RecordArgs = {
    phone?: string;
    address?: string;
    referrer?: string;
    reason?: string;
    guardian?: { name: string; relation: string; email?: string; phone?: string };
};

/**
 * Valide les champs du dossier et les renvoie prêts à écrire : vide ou absent, un champ vaut
 * `undefined` et `patch` le retire du document. Le message d'erreur ne recopie aucune valeur
 * (`referrer` et `reason` sont des données de santé).
 */
function recordFields(args: RecordArgs) {
    const input = {
        phone: args.phone ?? "",
        address: args.address ?? "",
        referrer: args.referrer ?? "",
        reason: args.reason ?? "",
        guardian: {
            name: args.guardian?.name ?? "",
            relation: args.guardian?.relation ?? "",
            email: args.guardian?.email ?? "",
            phone: args.guardian?.phone ?? "",
        },
    };
    const errors = validatePatientRecordFields(input);
    const message = Object.values(errors).find(Boolean);
    if (message) {
        throw new ConvexError(message);
    }
    return normalizePatientRecordFields(input);
}

export const create = mutation({
    args: {
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        DoB: v.string(),
        directPayment: v.optional(v.boolean()),
        ...recordArgs,
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidDoB(args.DoB);
        assertValidNameAndEmail(args);
        const record = recordFields(args);

        await ctx.db.insert("patients", {
            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            DoB: args.DoB,
            status: "pending",
            directPayment: args.directPayment || false,
            ...record,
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
        directPayment: v.boolean(),
        // Le formulaire envoie toujours tous les champs : absent ou vide, un champ est retiré.
        ...recordArgs,
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        assertValidDoB(args.DoB);
        assertValidNameAndEmail(args);
        const record = recordFields(args);
        await ctx.db.patch(args.id, {
            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            DoB: args.DoB,
            directPayment: args.directPayment,
            ...record,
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

/**
 * Rappels de séance pour ce patient (étape F4.1) : `false` le désinscrit, `true` le réinscrit
 * (le champ est alors retiré : absent, il reçoit les rappels si le praticien les a activés).
 */
export const set_reminders = mutation({
    args: {
        id: v.id("patients"),
        reminders: v.boolean(),
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.id, userId);
        await ctx.db.patch(args.id, { reminders: args.reminders ? undefined : false });
        return null;
    }
});
