import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { getOwned, requireUserId } from "./lib/auth";

// Numérotation des factures (étape 16.2). Une facture par patient et par mois ; numéro
// `YYYY-NNNN`, séquentiel par compte et par année. Le `userId` vient toujours de l'identité.

/** Numéro affiché sur la facture : année et séquence sur 4 chiffres (ex. 2026-0001). */
const formatNumber = (year: number, sequence: number) =>
  `${year}-${String(sequence).padStart(4, "0")}`;

/**
 * Attribue le numéro de la facture d'un patient pour un mois (1 à 12), ou retourne celui
 * déjà attribué. Les mutations Convex sont sérialisables : deux appels concurrents ne
 * peuvent pas obtenir la même séquence.
 */
export const issue = mutation({
  args: {
    patientId: v.id("patients"),
    year: v.number(),
    month: v.number(),
  },
  returns: v.string(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const { year, month } = args;
    if (!Number.isInteger(year) || year < 2000 || year > 9999) {
      throw new ConvexError("Année invalide");
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new ConvexError("Mois invalide");
    }
    const patient = await getOwned(ctx, "patients", args.patientId, userId);

    const existing = await ctx.db
      .query("invoices")
      .withIndex("by_user_patient_month", (q) =>
        q.eq("userId", userId).eq("patientId", patient._id).eq("year", year).eq("month", month),
      )
      .first();
    if (existing) {
      return existing.number;
    }

    const last = await ctx.db
      .query("invoices")
      .withIndex("by_user_year_sequence", (q) => q.eq("userId", userId).eq("year", year))
      .order("desc")
      .first();
    const sequence = (last?.sequence ?? 0) + 1;
    const number = formatNumber(year, sequence);
    await ctx.db.insert("invoices", {
      userId,
      patientId: patient._id,
      year,
      month,
      sequence,
      number,
      issuedAt: Date.now(),
    });
    return number;
  },
});
