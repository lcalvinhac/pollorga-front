import { ConvexError } from "convex/values";
import type { DatabaseReader } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

/**
 * Règles des règlements (étape F3.1 de docs/feature-proposals.md), utilisées par
 * convex/payments.ts et get_monthly_billing (convex/seance.ts).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */

/** Montant maximal d'un règlement, en euros (garde-fou de saisie). */
export const PAYMENT_AMOUNT_MAX = 100_000;

/** Montant d'un règlement : euros, strictement positif, au centime près, sinon ConvexError. */
export function assertValidPaymentAmount(amount: number): number {
    const cents = amount * 100;
    if (!Number.isFinite(amount) || amount <= 0 || amount > PAYMENT_AMOUNT_MAX || Math.abs(cents - Math.round(cents)) > 1e-6) {
        throw new ConvexError(`Montant invalide : un montant en euros entre 0,01 et ${PAYMENT_AMOUNT_MAX}, au centime près`);
    }
    return Math.round(cents) / 100;
}

export const toCents = (euros: number) => Math.round(euros * 100);

/**
 * Séances couvertes par `creditCents` : les séances sont réglées dans l'ordre reçu (chronologique),
 * chacune seulement quand le reste du crédit couvre tout son prix. La première séance non couverte
 * arrête l'imputation : un règlement partiel ne paie jamais une séance plus récente avant une plus
 * ancienne. Une séance sans tarif (`priceCents` null) n'est jamais couverte et ne bloque pas les
 * suivantes : son montant est inconnu.
 */
export function allocatePayments<T extends { priceCents: number | null }>(
    seances: readonly T[],
    creditCents: number,
): Set<T> {
    const paid = new Set<T>();
    let remaining = creditCents;
    for (const seance of seances) {
        if (seance.priceCents === null) continue;
        if (seance.priceCents > remaining) break;
        remaining -= seance.priceCents;
        paid.add(seance);
    }
    return paid;
}

/**
 * Règlements du patient qui couvrent au moins une des séances `seanceIds`. Un règlement porte
 * sur les séances d'un patient pour un mois (payments.record) : lire ceux du patient suffit.
 */
export async function paymentsCovering(
    db: DatabaseReader,
    userId: string,
    patientId: Id<"patients">,
    seanceIds: ReadonlySet<Id<"seances">>,
): Promise<Doc<"payments">[]> {
    if (seanceIds.size === 0) return [];
    const payments = await db
        .query("payments")
        .withIndex("by_user_patient", (q) => q.eq("userId", userId).eq("patientId", patientId))
        .collect();
    return payments.filter((payment) => payment.seanceIds.some((id) => seanceIds.has(id)));
}
