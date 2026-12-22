import { ConvexError, v } from "convex/values";
import type { DatabaseReader, DatabaseWriter } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { isValidDate, monthRange } from "@/lib/time";
import { getSeancePrice, newPatientSeanceCountOf, type Tariff } from "@/lib/pricing";
import { compareSeanceDateTime } from "@/lib/seance";
import { getOwned, requireUserId } from "./lib/auth";
import { readTariffs } from "./lib/tariffs";
import { isBillableAttendance } from "./lib/attendance";
import { paymentMethodValidator } from "./lib/paymentMethod";
import { allocatePayments, assertValidPaymentAmount, paymentsCovering, toCents } from "./lib/payments";
import { billedDuration, getNewPatientSeanceIds } from "./seance";

/**
 * Règlements (étape F3.1 de docs/feature-proposals.md). Un règlement porte sur les séances
 * facturables d'un patient pour un mois. `seances.isPayed` reste l'état « payé » lu partout :
 * après chaque règlement enregistré ou supprimé, les séances concernées sont recalculées
 * (`reallocate`). Les séances sont réglées dans l'ordre chronologique, chacune quand le total des
 * règlements couvre tout son prix (allocatePayments, convex/lib/payments.ts) : un règlement
 * partiel laisse le mois « partiellement payé », le complément le termine.
 * Une séance payée avant cette étape (sans règlement) garde sa valeur et n'entre dans aucun calcul.
 */

export interface PricingContext {
    billMissedSeances: boolean;
    newPatientSeanceCount: number;
    tariffs: Tariff[];
}

/** Réglages de facturation du compte, comme dans get_monthly_billing (convex/seance.ts). */
export async function readPricingContext(db: DatabaseReader, userId: string): Promise<PricingContext> {
    const practitioner = await db
        .query("practitioners")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .unique();
    return {
        billMissedSeances: practitioner?.billMissedSeances === true,
        newPatientSeanceCount: newPatientSeanceCountOf(practitioner),
        tariffs: await readTariffs(db, userId),
    };
}

/** Séance facturée par get_monthly_billing : ni partie reportée d'une scission, ni annulée (F1.2). */
export const isBilledSeance = (seance: Doc<"seances">, pricing: PricingContext) =>
    seance.split?.role !== "part" && isBillableAttendance(seance.attendance, pricing.billMissedSeances);

export interface PricedSeance {
    seance: Doc<"seances">;
    /** Prix en centimes, ou `null` sans tarif (étape F2.2). */
    priceCents: number | null;
}

/** Prix des séances d'un patient, triées par date puis heure, avec les règles de get_monthly_billing. */
export async function priceSeances(
    db: DatabaseReader,
    userId: string,
    patientId: Id<"patients">,
    seances: Doc<"seances">[],
    pricing: PricingContext,
): Promise<PricedSeance[]> {
    const newIds = await getNewPatientSeanceIds(db, userId, patientId, pricing.newPatientSeanceCount);
    const sorted = [...seances].sort(compareSeanceDateTime);
    return Promise.all(sorted.map(async (seance) => {
        const duration = await billedDuration(db, userId, seance);
        const price = getSeancePrice(pricing.tariffs, seance.type, duration, newIds.has(seance._id));
        return { seance, priceCents: price === null ? null : toCents(price) };
    }));
}

function assertValidMonth(year: number, month: number) {
    if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new ConvexError("Année invalide");
    if (!Number.isInteger(month) || month < 1 || month > 12) throw new ConvexError("Mois invalide");
}

/**
 * État des règlements d'un patient pour un mois. `candidates` : les séances facturées du mois
 * que les règlements peuvent régler, c'est-à-dire non payées ou déjà couvertes par un règlement
 * (une séance payée sans règlement, avant l'étape F3.1, en est exclue).
 */
async function readMonthState(
    db: DatabaseReader,
    userId: string,
    patientId: Id<"patients">,
    year: number,
    month: number,
) {
    const pricing = await readPricingContext(db, userId);
    const { start, end } = monthRange(year, month);
    const seances = (
        await db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", userId).eq("patientId", patientId).gte("date", start).lte("date", end),
            )
            .collect()
    ).filter((seance) => isBilledSeance(seance, pricing));
    const payments = await paymentsCovering(db, userId, patientId, new Set(seances.map((s) => s._id)));
    const covered = new Set(payments.flatMap((payment) => payment.seanceIds));
    const candidates = seances.filter((seance) => !seance.isPayed || covered.has(seance._id));
    return {
        pricing,
        payments,
        candidates,
        paidWithoutPaymentCount: seances.length - candidates.length,
    };
}

/**
 * Recalcule `isPayed` des séances `seedIds` et de toutes celles des règlements qui les couvrent,
 * à partir du total de ces règlements. La partie reportée d'une séance scindée suit sa séance
 * d'origine, comme dans mark_billed. Retourne le nombre de séances payées.
 */
async function reallocate(
    db: DatabaseWriter,
    userId: string,
    patientId: Id<"patients">,
    seedIds: ReadonlySet<Id<"seances">>,
): Promise<number> {
    const payments = await paymentsCovering(db, userId, patientId, seedIds);
    const ids = new Set(seedIds);
    for (const payment of payments) {
        for (const id of payment.seanceIds) ids.add(id);
    }
    const pricing = await readPricingContext(db, userId);
    const seances: Doc<"seances">[] = [];
    for (const id of ids) {
        const seance = await db.get(id);
        // Séance supprimée ou devenue non facturée (annulée) depuis le règlement : ignorée.
        if (seance && seance.userId === userId && seance.patientId === patientId && isBilledSeance(seance, pricing)) {
            seances.push(seance);
        }
    }
    const priced = await priceSeances(db, userId, patientId, seances, pricing);
    const creditCents = payments.reduce((sum, payment) => sum + toCents(payment.amount), 0);
    const paid = allocatePayments(priced, creditCents);

    for (const entry of priced) {
        const isPayed = paid.has(entry);
        const { seance } = entry;
        if (seance.isPayed !== isPayed) {
            await db.patch(seance._id, { isPayed });
        }
        if (seance.split?.role === "original") {
            const part = await db.get(seance.split.partId);
            if (part && part.userId === userId && part.isPayed !== isPayed) {
                await db.patch(part._id, { isPayed });
            }
        }
    }
    return paid.size;
}

const paymentSummaryValidator = v.object({
    _id: v.id("payments"),
    amount: v.number(),
    method: paymentMethodValidator,
    date: v.string(),
});

/** Règlements d'un patient pour un mois et reste à payer, pour la fenêtre « Paiement » de la facturation. */
export const for_month = query({
    args: {
        patientId: v.id("patients"),
        year: v.number(),
        month: v.number(),
    },
    returns: v.object({
        payments: v.array(paymentSummaryValidator),
        /** Montant des séances réglables du mois moins les règlements, en euros (0 au minimum). */
        remaining: v.number(),
        /** Séances réglables du mois (non payées ou couvertes par un règlement). */
        seanceCount: v.number(),
        /** Séances payées sans règlement (avant l'étape F3.1). */
        paidWithoutPaymentCount: v.number(),
    }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidMonth(args.year, args.month);
        await getOwned(ctx, "patients", args.patientId, userId);
        const state = await readMonthState(ctx.db, userId, args.patientId, args.year, args.month);
        const priced = await priceSeances(ctx.db, userId, args.patientId, state.candidates, state.pricing);
        const dueCents = priced.reduce((sum, entry) => sum + (entry.priceCents ?? 0), 0);
        const creditCents = state.payments.reduce((sum, payment) => sum + toCents(payment.amount), 0);
        return {
            payments: state.payments
                .map(({ _id, amount, method, date }) => ({ _id, amount, method, date }))
                .sort((a, b) => a.date.localeCompare(b.date)),
            remaining: Math.max(dueCents - creditCents, 0) / 100,
            seanceCount: state.candidates.length,
            paidWithoutPaymentCount: state.paidWithoutPaymentCount,
        };
    },
});

/**
 * Enregistre un règlement pour les séances facturées d'un patient sur un mois (1 à 12), puis
 * marque payées celles que le total des règlements couvre. Rattaché à la facture du mois si elle
 * a déjà un numéro (convex/invoices.ts).
 */
export const record = mutation({
    args: {
        patientId: v.id("patients"),
        year: v.number(),
        month: v.number(),
        amount: v.number(),
        method: paymentMethodValidator,
        date: v.string(),
    },
    returns: v.object({
        paymentId: v.id("payments"),
        paidCount: v.number(),
        seanceCount: v.number(),
    }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidMonth(args.year, args.month);
        if (!isValidDate(args.date)) throw new ConvexError("Date invalide");
        const amount = assertValidPaymentAmount(args.amount);
        const patient = await getOwned(ctx, "patients", args.patientId, userId);

        const state = await readMonthState(ctx.db, userId, patient._id, args.year, args.month);
        if (state.candidates.length === 0) {
            throw new ConvexError("Aucune séance à régler pour ce mois");
        }
        const invoice = await ctx.db
            .query("invoices")
            .withIndex("by_user_patient_month", (q) =>
                q.eq("userId", userId).eq("patientId", patient._id).eq("year", args.year).eq("month", args.month),
            )
            .first();
        const seanceIds = state.candidates.map((seance) => seance._id);
        const paymentId = await ctx.db.insert("payments", {
            userId,
            patientId: patient._id,
            ...(invoice ? { invoiceId: invoice._id } : {}),
            seanceIds,
            amount,
            method: args.method,
            date: args.date,
        });
        const paidCount = await reallocate(ctx.db, userId, patient._id, new Set(seanceIds));
        return { paymentId, paidCount, seanceCount: seanceIds.length };
    },
});

/**
 * Supprime un règlement et recalcule ses séances avec les règlements restants : celles qu'ils ne
 * couvrent plus repassent « non payées ».
 */
export const remove = mutation({
    args: { id: v.id("payments") },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const payment = await getOwned(ctx, "payments", args.id, userId);
        await ctx.db.delete(payment._id);
        await reallocate(ctx.db, userId, payment.patientId, new Set(payment.seanceIds));
        return null;
    },
});

/**
 * Attestation de paiement annuelle d'un patient (étape F3.4) : séances de l'année (passées ou du
 * jour) facturées et payées, avec leur prix, pour la mutuelle.
 *
 * Une séance compte quand elle est payée (`isPayed`), qu'un règlement la couvre (F3.1) ou non :
 * une séance en paiement direct, ou marquée payée avant l'étape F3.1, n'a pas de règlement mais
 * a bien été payée ; l'omettre priverait le patient de son remboursement. Une séance partiellement
 * couverte n'est pas payée (allocatePayments) : elle n'est pas attestée. Le montant d'une séance
 * est son prix (règles de get_monthly_billing, priceSeances), car un règlement ne paie une séance
 * que pour son prix entier.
 *
 * `paymentsTotal` (règlements du patient datés de l'année) permet de comparer : il égale `total`
 * quand toutes les séances attestées ont un règlement, que les règlements de l'année ne portent
 * que sur des séances de l'année et ne laissent pas de reste non imputé.
 */
export const certificate = query({
    args: {
        patientId: v.id("patients"),
        year: v.number(),
        /** Jour local du client ("YYYY-MM-DD") : les séances à venir ne sont pas attestées. */
        today: v.string(),
    },
    returns: v.object({
        firstName: v.string(),
        lastName: v.string(),
        /** Responsable légal (F1.3), nommé comme payeur. */
        payer: v.union(v.object({ name: v.string(), relation: v.string() }), v.null()),
        /** Séances attestées, par date puis heure. Montants en euros. */
        seances: v.array(v.object({ date: v.string(), amount: v.number() })),
        total: v.number(),
        /** Séances attestées sans règlement enregistré (paiement direct, payées avant F3.1). */
        withoutPaymentCount: v.number(),
        /** Règlements du patient datés de l'année, en euros. */
        paymentsTotal: v.number(),
        /** Séances payées sans tarif : leur montant est inconnu, l'attestation est refusée. */
        missingTariffDates: v.array(v.string()),
    }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        if (!Number.isInteger(args.year) || args.year < 2000 || args.year > 9999) throw new ConvexError("Année invalide");
        if (!isValidDate(args.today)) throw new ConvexError("Date invalide");
        const patient = await getOwned(ctx, "patients", args.patientId, userId);

        const start = `${args.year}-01-01`;
        const yearEnd = `${args.year}-12-31`;
        const end = args.today < yearEnd ? args.today : yearEnd;
        const pricing = await readPricingContext(ctx.db, userId);
        const seances = start > end
            ? []
            : (
                await ctx.db
                    .query("seances")
                    .withIndex("by_user_patient_date", (q) =>
                        q.eq("userId", userId).eq("patientId", patient._id).gte("date", start).lte("date", end),
                    )
                    .collect()
            ).filter((seance) => seance.isPayed && isBilledSeance(seance, pricing));

        const patientPayments = await ctx.db
            .query("payments")
            .withIndex("by_user_patient", (q) => q.eq("userId", userId).eq("patientId", patient._id))
            .collect();
        const covered = new Set(patientPayments.flatMap((payment) => payment.seanceIds));
        const paymentsCents = patientPayments
            .filter((payment) => payment.date >= start && payment.date <= yearEnd)
            .reduce((sum, payment) => sum + toCents(payment.amount), 0);

        const priced = await priceSeances(ctx.db, userId, patient._id, seances, pricing);
        const certified: { date: string; amount: number }[] = [];
        const missingTariffDates: string[] = [];
        let totalCents = 0;
        let withoutPaymentCount = 0;
        for (const { seance, priceCents } of priced) {
            if (priceCents === null) {
                missingTariffDates.push(seance.date);
                continue;
            }
            certified.push({ date: seance.date, amount: priceCents / 100 });
            totalCents += priceCents;
            if (!covered.has(seance._id)) withoutPaymentCount++;
        }

        return {
            firstName: patient.firstName,
            lastName: patient.lastName,
            payer: patient.guardian ? { name: patient.guardian.name, relation: patient.guardian.relation } : null,
            seances: certified,
            total: totalCents / 100,
            withoutPaymentCount,
            paymentsTotal: paymentsCents / 100,
            missingTariffDates,
        };
    },
});
