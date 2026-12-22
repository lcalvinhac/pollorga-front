import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { query } from "./_generated/server";
import type { DatabaseReader } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { isValidDate } from "@/lib/time";
import { requireUserId } from "./lib/auth";
import { PAYMENT_METHODS, paymentMethodValidator, type PaymentMethod } from "./lib/paymentMethod";
import { toCents } from "./lib/payments";
import { isBilledSeance, priceSeances, readPricingContext } from "./payments";

/**
 * Rapports (étape F3.3 de docs/feature-proposals.md) : chiffre d'affaires de l'année, facturé
 * contre encaissé, répartition par moyen de paiement, taux d'absence, et le livre des recettes
 * (export CSV, une ligne par règlement).
 *
 * - Facturé : séances du mois avec les règles et les prix de get_monthly_billing (convex/seance.ts),
 *   à travers isBilledSeance et priceSeances (convex/payments.ts). La somme des mois de l'année
 *   est donc la somme des totaux de la page de facturation.
 * - Encaissé : règlements (table `payments`, étape F3.1) datés du mois. Les séances en paiement
 *   direct et celles marquées payées avant l'étape F3.1 n'ont pas de règlement : elles n'y sont
 *   pas, le montant des premières est renvoyé à part (`directPaymentElapsed`).
 *
 * Limites de lecture de Convex (32 000 documents lus et 4 096 appels `db.get`/`db.query` par
 * requête) : `year` lit les séances d'une seule année par index, une fois chaque patient de
 * l'année, et les règlements de l'année. Pour « Audit A » (503 patients), cela reste sous ces
 * limites. Le livre des recettes, qui lit en plus patient et facture de chaque règlement, est
 * paginé (`payments_page`).
 */

function assertValidYear(year: number) {
    if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new ConvexError("Année invalide");
}

const yearRange = (year: number) => ({ start: `${year}-01-01`, end: `${year}-12-31` });

/** Mois (1 à 12) d'une date "YYYY-MM-DD". */
const monthOf = (date: string) => Number(date.slice(5, 7));

export const year = query({
    args: {
        year: v.number(),
        /** Jour local du client ("YYYY-MM-DD") : borne des séances passées. Convex tourne en UTC. */
        today: v.string(),
    },
    returns: v.object({
        /** Douze mois, de janvier à décembre. Montants en euros. */
        months: v.array(v.object({
            month: v.number(),
            billed: v.number(),
            collected: v.number(),
            /** Séances facturées sans tarif : comptées 0, comme sur la page de facturation. */
            missingTariffCount: v.number(),
        })),
        /** Règlements de l'année par moyen de paiement, dans l'ordre de PAYMENT_METHODS. */
        methods: v.array(v.object({
            method: paymentMethodValidator,
            amount: v.number(),
            count: v.number(),
        })),
        attendance: v.object({
            /** Séances passées ou du jour, non annulées (hors parties reportées d'une scission). */
            pastCount: v.number(),
            /** Parmi elles, absences non excusées. */
            missedCount: v.number(),
            /** Séances annulées de l'année. */
            cancelledCount: v.number(),
        }),
        /** Séances passées de patients en paiement direct, sans règlement enregistré, en euros. */
        directPaymentElapsed: v.number(),
    }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidYear(args.year);
        if (!isValidDate(args.today)) throw new ConvexError("Date invalide");
        const { start, end } = yearRange(args.year);

        const pricing = await readPricingContext(ctx.db, userId);
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_date", (q) => q.eq("userId", userId).gte("date", start).lte("date", end))
            .collect();

        const billedCents = new Array<number>(12).fill(0);
        const missing = new Array<number>(12).fill(0);
        let pastCount = 0;
        let missedCount = 0;
        let cancelledCount = 0;
        let directPaymentCents = 0;

        const byPatient = new Map<Id<"patients">, Doc<"seances">[]>();
        for (const seance of seances) {
            // Une partie reportée appartient à sa séance d'origine : ni facturée ni comptée à part.
            if (seance.split?.role === "part") continue;
            if (seance.attendance === "cancelled") {
                cancelledCount++;
            } else if (seance.date <= args.today) {
                pastCount++;
                if (seance.attendance === "missed") missedCount++;
            }
            if (!isBilledSeance(seance, pricing)) continue;
            const list = byPatient.get(seance.patientId);
            if (list) list.push(seance);
            else byPatient.set(seance.patientId, [seance]);
        }

        for (const [patientId, list] of byPatient) {
            const patient = await ctx.db.get(patientId);
            // Comme get_monthly_billing : un patient supprimé n'est pas compté.
            if (!patient || patient.userId !== userId) continue;
            const priced = await priceSeances(ctx.db, userId, patientId, list, pricing);
            for (const { seance, priceCents } of priced) {
                const index = monthOf(seance.date) - 1;
                if (priceCents === null) {
                    missing[index]!++;
                    continue;
                }
                billedCents[index]! += priceCents;
                if (patient.directPayment && seance.date <= args.today) directPaymentCents += priceCents;
            }
        }

        const payments = await ctx.db
            .query("payments")
            .withIndex("by_user_date", (q) => q.eq("userId", userId).gte("date", start).lte("date", end))
            .collect();
        const collectedCents = new Array<number>(12).fill(0);
        const methodCents = new Map<PaymentMethod, { cents: number; count: number }>();
        for (const payment of payments) {
            const cents = toCents(payment.amount);
            collectedCents[monthOf(payment.date) - 1]! += cents;
            const entry = methodCents.get(payment.method) ?? { cents: 0, count: 0 };
            entry.cents += cents;
            entry.count++;
            methodCents.set(payment.method, entry);
        }

        return {
            months: billedCents.map((cents, index) => ({
                month: index + 1,
                billed: cents / 100,
                collected: collectedCents[index]! / 100,
                missingTariffCount: missing[index]!,
            })),
            methods: PAYMENT_METHODS.map((method) => {
                const entry = methodCents.get(method);
                return { method, amount: (entry?.cents ?? 0) / 100, count: entry?.count ?? 0 };
            }),
            attendance: { pastCount, missedCount, cancelledCount },
            directPaymentElapsed: directPaymentCents / 100,
        };
    },
});

/** Nombre maximal de règlements par page du livre des recettes. */
const PAYMENTS_PAGE_MAX = 200;

/**
 * Numéro de la facture d'un règlement : celle qu'il porte, sinon celle du patient pour le mois de
 * ses séances (un règlement enregistré avant l'émission de la facture n'en porte pas).
 */
async function invoiceNumberOf(
    db: DatabaseReader,
    userId: string,
    payment: Doc<"payments">,
): Promise<string | null> {
    if (payment.invoiceId) {
        const invoice = await db.get(payment.invoiceId);
        return invoice && invoice.userId === userId ? invoice.number : null;
    }
    const firstId = payment.seanceIds[0];
    const seance = firstId ? await db.get(firstId) : null;
    if (!seance || seance.userId !== userId) return null;
    const invoice = await db
        .query("invoices")
        .withIndex("by_user_patient_month", (q) =>
            q.eq("userId", userId)
                .eq("patientId", payment.patientId)
                .eq("year", Number(seance.date.slice(0, 4)))
                .eq("month", monthOf(seance.date)),
        )
        .first();
    return invoice?.number ?? null;
}

/**
 * Une page du livre des recettes de l'année : règlements par date croissante, avec le nom du
 * patient et le numéro de facture. Le client lit toutes les pages et construit le CSV ; rien
 * n'est journalisé.
 */
export const payments_page = query({
    args: {
        year: v.number(),
        paginationOpts: paginationOptsValidator,
    },
    returns: v.object({
        page: v.array(v.object({
            _id: v.id("payments"),
            date: v.string(),
            /** `null` : patient supprimé. */
            patientName: v.union(v.string(), v.null()),
            invoiceNumber: v.union(v.string(), v.null()),
            amount: v.number(),
            method: paymentMethodValidator,
        })),
        isDone: v.boolean(),
        continueCursor: v.string(),
    }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidYear(args.year);
        const { start, end } = yearRange(args.year);
        const numItems = Math.min(Math.max(Math.floor(args.paginationOpts.numItems), 1), PAYMENTS_PAGE_MAX);

        const result = await ctx.db
            .query("payments")
            .withIndex("by_user_date", (q) => q.eq("userId", userId).gte("date", start).lte("date", end))
            .order("asc")
            .paginate({ ...args.paginationOpts, numItems });

        const names = new Map<Id<"patients">, string | null>();
        const page = [];
        for (const payment of result.page) {
            if (!names.has(payment.patientId)) {
                const patient = await ctx.db.get(payment.patientId);
                names.set(
                    payment.patientId,
                    patient && patient.userId === userId ? `${patient.firstName} ${patient.lastName}` : null,
                );
            }
            page.push({
                _id: payment._id,
                date: payment.date,
                patientName: names.get(payment.patientId) ?? null,
                invoiceNumber: await invoiceNumberOf(ctx.db, userId, payment),
                amount: payment.amount,
                method: payment.method,
            });
        }
        return { page, isDone: result.isDone, continueCursor: result.continueCursor };
    },
});
