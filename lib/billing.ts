/**
 * Helpers purs de la page de facturation mensuelle. Les montants viennent de
 * api.seance.get_monthly_billing (barème de lib/pricing.ts) : rien n'est retarifé ici.
 */

/** Ligne de get_monthly_billing, réduite aux champs utilisés pour les statistiques. */
export interface PatientMonthBilling {
    directPayment: boolean;
    total: number;
    sessionCount: number;
    /** Séances pas encore facturées. */
    billableCount: number;
    paidCount: number;
}

export interface BillingStats {
    /** Nombre de séances du mois. */
    total: number;
    /** Séances facturées. */
    billed: number;
    /** Séances payées. */
    paid: number;
    /** Montant encaissé en euros : tout le total en paiement direct, sinon au prorata des séances payées. */
    monthTotal: number;
    /** Part des séances facturées, en %, une décimale ("0.0" sans séance). */
    billingProgress: string;
    /** Part des séances facturées qui sont payées, en %, une décimale ("0.0" sans séance facturée). */
    paymentProgress: string;
}

export function computeBillingStats(rows: readonly PatientMonthBilling[] | undefined): BillingStats {
    let total = 0;
    let billed = 0;
    let paid = 0;
    let monthTotal = 0;
    for (const row of rows ?? []) {
        total += row.sessionCount;
        billed += row.sessionCount - row.billableCount;
        paid += row.paidCount;
        if (row.directPayment) {
            monthTotal += row.total;
        } else {
            const paidRatio = row.sessionCount > 0 ? row.paidCount / row.sessionCount : 0;
            monthTotal += row.total * paidRatio;
        }
    }
    return {
        total,
        billed,
        paid,
        monthTotal,
        billingProgress: total > 0 ? ((billed / total) * 100).toFixed(1) : "0.0",
        paymentProgress: billed > 0 ? ((paid / billed) * 100).toFixed(1) : "0.0",
    };
}

/** Montant en euros arrondi à l'euro, format français ("1 234 €"). */
export function formatEuros(value: number): string {
    return value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
}
