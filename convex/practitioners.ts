import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { validatePractitionerFields } from "./lib/practitionerValidation";
import { timeZoneValidator } from "./lib/timeZone";
import { workingHoursError, workingHoursValidator } from "./lib/unavailability";
import { doc } from "convex-helpers/validators";
import schema from "./schema";
import { NEW_PATIENT_SEANCE_COUNT_MAX } from "@/lib/pricing";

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

/** Valeur facultative sans espaces superflus, ou `undefined` si elle est absente ou vide. */
const optional = (value: string | undefined) => value?.trim() || undefined;

/** Crée ou met à jour le profil de l'utilisateur connecté. */
export const upsert = mutation({
  args: {
    name: v.string(),
    profession: v.string(),
    contactEmail: v.string(),
    siret: v.optional(v.string()),
    adeliOrRpps: v.optional(v.string()),
    address: v.optional(v.string()),
  },
  returns: v.id("practitioners"),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const fields = {
      name: args.name.trim(),
      profession: args.profession.trim(),
      contactEmail: args.contactEmail.trim(),
      // Champs facultatifs : vides, ils valent `undefined`, ce qui les retire au `patch`.
      siret: optional(args.siret),
      adeliOrRpps: optional(args.adeliOrRpps),
      address: optional(args.address),
    };
    const errors = validatePractitionerFields(fields);
    const message =
      errors.name ?? errors.profession ?? errors.contactEmail ?? errors.siret ?? errors.adeliOrRpps;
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

/**
 * Facturer ou non les absences non excusées (étape F1.2). Le réglage est porté par le profil :
 * il faut l'avoir enregistré avant (nom, profession et e-mail sont obligatoires).
 */
export const set_bill_missed_seances = mutation({
  args: { billMissedSeances: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!existing) {
      throw new ConvexError("Enregistrez d'abord votre profil");
    }
    await ctx.db.patch(existing._id, { billMissedSeances: args.billMissedSeances });
    return null;
  },
});

/**
 * Nombre de premières séances d'un patient facturées au tarif « nouveau patient » (étape F2.3).
 * Porté par le profil, comme set_bill_missed_seances. Absent : NEW_PATIENT_SEANCE_COUNT.
 */
export const set_new_patient_seance_count = mutation({
  args: { newPatientSeanceCount: v.number() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const count = args.newPatientSeanceCount;
    if (!Number.isInteger(count) || count < 0 || count > NEW_PATIENT_SEANCE_COUNT_MAX) {
      throw new ConvexError(`Indiquez un nombre entier entre 0 et ${NEW_PATIENT_SEANCE_COUNT_MAX}`);
    }
    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!existing) {
      throw new ConvexError("Enregistrez d'abord votre profil");
    }
    await ctx.db.patch(existing._id, { newPatientSeanceCount: count });
    return null;
  },
});

/**
 * Rappels de séance par e-mail (étape F4.1), envoyés environ 24 h avant par convex/reminders.ts.
 * Porté par le profil, comme set_bill_missed_seances : son nom, son adresse et son e-mail de
 * contact figurent dans le rappel. Absent : désactivés.
 */
export const set_seance_reminders = mutation({
  args: { seanceReminders: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!existing) {
      throw new ConvexError("Enregistrez d'abord votre profil");
    }
    await ctx.db.patch(existing._id, { seanceReminders: args.seanceReminders });
    return null;
  },
});

/**
 * Fuseau horaire du cabinet (convex/lib/timeZone.ts) : les heures des séances y sont lues par le
 * cron des rappels. Liste fermée, validée par `timeZoneValidator`.
 */
export const set_time_zone = mutation({
  args: { timeZone: timeZoneValidator },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!existing) {
      throw new ConvexError("Enregistrez d'abord votre profil");
    }
    await ctx.db.patch(existing._id, { timeZone: args.timeZone });
    return null;
  },
});

/**
 * Horaires d'ouverture du cabinet (étape F4.2), une plage par jour de la semaine ; `null` les
 * retire (aucune restriction). Un tableau vide est refusé (`workingHoursError`). Une séance hors horaires reste possible : la modale avertit.
 */
export const set_working_hours = mutation({
  args: { workingHours: v.union(workingHoursValidator, v.null()) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const workingHours = args.workingHours
      ? [...args.workingHours].sort((a, b) => a.weekday - b.weekday)
      : undefined;
    const error = workingHours ? workingHoursError(workingHours) : null;
    if (error) {
      throw new ConvexError(error);
    }
    const existing = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    if (!existing) {
      throw new ConvexError("Enregistrez d'abord votre profil");
    }
    await ctx.db.patch(existing._id, { workingHours });
    return null;
  },
});
