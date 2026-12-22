import { ConvexError, v } from "convex/values";
import type { DatabaseReader } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { isValidDate, monthRange } from "@/lib/time";
import { getOwned, requireUserId } from "./lib/auth";
import { invoiceRecipient } from "./lib/invoiceRecipient";
import { paymentsCovering, toCents } from "./lib/payments";
import { isBilledSeance, priceSeances, readPricingContext, type PricedSeance, type PricingContext } from "./payments";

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

// Impayés et relances (étape F3.2 de docs/feature-proposals.md).

/**
 * Années remontées par la liste des impayés, en plus de l'année en cours : borne le nombre de
 * factures (et de séances) lues par la query, pour rester loin des limites de lecture de Convex.
 */
const UNPAID_LOOKBACK_YEARS = 2;

interface UnpaidBalance {
  /**
   * Reste dû en centimes : prix des séances facturées non payées du mois, moins le crédit des
   * règlements non imputé ; les séances sans tarif comptent 0 (voir `missingTariffCount`).
   */
  dueCents: number;
  /** Séances facturées et non payées. */
  unpaidCount: number;
  /** Parmi elles, séances sans tarif (étape F2.2) : leur montant n'est pas compté. */
  missingTariffCount: number;
}

/**
 * Reste dû d'une facture : séances facturées (`isBilled`) et non payées de son mois, avec les
 * règles de get_monthly_billing, moins la part des règlements (étape F3.1) qui n'a encore payé
 * aucune séance entière. `null` si aucune séance facturée du mois n'est impayée.
 */
async function unpaidBalance(
  db: DatabaseReader,
  userId: string,
  invoice: Doc<"invoices">,
  pricing: PricingContext,
): Promise<UnpaidBalance | null> {
  const { start, end } = monthRange(invoice.year, invoice.month);
  const seances = (
    await db
      .query("seances")
      .withIndex("by_user_patient_date", (q) =>
        q.eq("userId", userId).eq("patientId", invoice.patientId).gte("date", start).lte("date", end),
      )
      .collect()
  ).filter((seance) => isBilledSeance(seance, pricing));
  const unpaid = seances.filter((seance) => seance.isBilled && !seance.isPayed);
  if (unpaid.length === 0) return null;

  // Crédit restant : total des règlements du mois moins les séances qu'ils ont déjà payées.
  const payments = await paymentsCovering(db, userId, invoice.patientId, new Set(seances.map((s) => s._id)));
  const covered = new Set(payments.flatMap((payment) => payment.seanceIds));
  const paidByPayments = seances.filter((seance) => seance.isPayed && covered.has(seance._id));
  const priced = await priceSeances(db, userId, invoice.patientId, [...unpaid, ...paidByPayments], pricing);
  const sum = (entries: PricedSeance[]) => entries.reduce((total, entry) => total + (entry.priceCents ?? 0), 0);
  const unpaidPriced = priced.filter((entry) => !entry.seance.isPayed);
  const creditCents = payments.reduce((total, payment) => total + toCents(payment.amount), 0);
  const leftoverCents = Math.max(creditCents - sum(priced.filter((entry) => entry.seance.isPayed)), 0);

  return {
    dueCents: Math.max(sum(unpaidPriced) - leftoverCents, 0),
    unpaidCount: unpaid.length,
    missingTariffCount: unpaidPriced.filter((entry) => entry.priceCents === null).length,
  };
}

/**
 * Factures dont au moins une séance facturée n'est pas payée, de la plus ancienne à la plus
 * récente, pour le filtre « Impayés » de la page de facturation. Les factures antérieures à
 * `UNPAID_LOOKBACK_YEARS` ans avant l'année de `today` ne sont pas lues.
 */
export const unpaid = query({
  args: {
    /** Jour local du client ("YYYY-MM-DD") : Convex tourne en UTC. */
    today: v.string(),
  },
  returns: v.array(
    v.object({
      invoiceId: v.id("invoices"),
      number: v.string(),
      patientId: v.id("patients"),
      patientName: v.string(),
      year: v.number(),
      month: v.number(),
      issuedAt: v.number(),
      lastReminderAt: v.optional(v.number()),
      /** Reste dû, en euros. */
      amountDue: v.number(),
      unpaidCount: v.number(),
      missingTariffCount: v.number(),
      /** Le patient (ou son responsable légal, F1.4) a une adresse e-mail valide. */
      hasRecipient: v.boolean(),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    if (!isValidDate(args.today)) throw new ConvexError("Date invalide");
    const fromYear = Number(args.today.slice(0, 4)) - UNPAID_LOOKBACK_YEARS;

    const invoices = await ctx.db
      .query("invoices")
      .withIndex("by_user_year_sequence", (q) => q.eq("userId", userId).gte("year", fromYear))
      .collect();
    const pricing = await readPricingContext(ctx.db, userId);
    const patients = new Map<Id<"patients">, Doc<"patients"> | null>();

    const rows = [];
    for (const invoice of invoices) {
      if (!patients.has(invoice.patientId)) {
        patients.set(invoice.patientId, await ctx.db.get(invoice.patientId));
      }
      const patient = patients.get(invoice.patientId);
      // Patient supprimé : ses séances aussi, il n'y a plus rien à relancer.
      if (!patient || patient.userId !== userId) continue;
      const balance = await unpaidBalance(ctx.db, userId, invoice, pricing);
      if (!balance) continue;
      rows.push({
        invoiceId: invoice._id,
        number: invoice.number,
        patientId: patient._id,
        patientName: `${patient.firstName} ${patient.lastName}`,
        year: invoice.year,
        month: invoice.month,
        issuedAt: invoice.issuedAt,
        ...(invoice.lastReminderAt !== undefined ? { lastReminderAt: invoice.lastReminderAt } : {}),
        amountDue: balance.dueCents / 100,
        unpaidCount: balance.unpaidCount,
        missingTariffCount: balance.missingTariffCount,
        hasRecipient: invoiceRecipient(patient) !== null,
      });
    }
    // Plus ancienne d'abord : mois facturé, puis date d'émission.
    return rows.sort((a, b) => a.year - b.year || a.month - b.month || a.issuedAt - b.issuedAt);
  },
});

/**
 * Données d'une relance, lues par app/api/send (mode `reminder`) avec le jeton de l'utilisateur :
 * le montant et le numéro viennent toujours du serveur, jamais du corps de la requête.
 */
export const reminder_details = query({
  args: { id: v.id("invoices") },
  returns: v.object({
    patientId: v.id("patients"),
    number: v.string(),
    year: v.number(),
    month: v.number(),
    /** Reste dû, en euros. */
    amountDue: v.number(),
  }),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const invoice = await getOwned(ctx, "invoices", args.id, userId);
    const pricing = await readPricingContext(ctx.db, userId);
    const balance = await unpaidBalance(ctx.db, userId, invoice, pricing);
    if (!balance || balance.dueCents === 0) {
      throw new ConvexError("Aucun montant à relancer pour cette facture");
    }
    // Une séance sans tarif compte 0 : la relance annoncerait un montant trop bas.
    if (balance.missingTariffCount > 0) {
      throw new ConvexError("Tarif manquant pour certaines séances : complétez-le avant de relancer");
    }
    return {
      patientId: invoice.patientId,
      number: invoice.number,
      year: invoice.year,
      month: invoice.month,
      amountDue: balance.dueCents / 100,
    };
  },
});

/**
 * Relance possible pour un patient et un mois, pour /facturation/[patientId] : même facture et même
 * reste dû que la liste « Impayés » (`unpaid`), envoyée par le même chemin (app/api/send, mode
 * `reminder`). `null` sans facture pour ce mois ou sans séance facturée impayée.
 */
export const reminder_status = query({
  args: { patientId: v.id("patients"), year: v.number(), month: v.number() },
  returns: v.union(
    v.null(),
    v.object({
      invoiceId: v.id("invoices"),
      number: v.string(),
      lastReminderAt: v.optional(v.number()),
      /** Reste dû, en euros. */
      amountDue: v.number(),
      missingTariffCount: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const patient = await getOwned(ctx, "patients", args.patientId, userId);
    const invoice = await ctx.db
      .query("invoices")
      .withIndex("by_user_patient_month", (q) =>
        q.eq("userId", userId).eq("patientId", patient._id).eq("year", args.year).eq("month", args.month),
      )
      .first();
    if (!invoice) return null;
    const balance = await unpaidBalance(ctx.db, userId, invoice, await readPricingContext(ctx.db, userId));
    if (!balance) return null;
    return {
      invoiceId: invoice._id,
      number: invoice.number,
      ...(invoice.lastReminderAt !== undefined ? { lastReminderAt: invoice.lastReminderAt } : {}),
      amountDue: balance.dueCents / 100,
      missingTariffCount: balance.missingTariffCount,
    };
  },
});

/** Enregistre l'envoi d'une relance (« Relancé le … »), appelé par app/api/send après l'envoi. */
export const mark_reminded = mutation({
  args: { id: v.id("invoices") },
  returns: v.number(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const invoice = await getOwned(ctx, "invoices", args.id, userId);
    const lastReminderAt = Date.now();
    await ctx.db.patch(invoice._id, { lastReminderAt });
    return lastReminderAt;
  },
});
