/**
 * Helpers purs de la page de facturation mensuelle. Les montants viennent de
 * api.seance.get_monthly_billing (tarifs du compte, table `tariffs`) : rien n'est retarifé ici.
 */

import type { Attendance } from "@/convex/lib/attendance";

/**
 * Libellé d'une absence non excusée facturée (étape F1.2), sur la page de facturation du patient
 * et dans la facture. Les séances annulées ne sont jamais facturées (voir isBillableAttendance).
 */
export const MISSED_SEANCE_LABEL = "Absence non excusée";

/**
 * Affiché à la place d'un montant quand une séance n'a aucun tarif (étape F2.2), sur la page de
 * facturation et dans la facture : jamais « 0 € ».
 */
export const MISSING_TARIFF_LABEL = "Tarif manquant";

/** Libellé de facturation d'une séance : son type, suivi de MISSED_SEANCE_LABEL pour une absence. */
export function billedSeanceLabel(type: string, attendance: Attendance | undefined): string {
    return attendance === "missed" ? `${type} : ${MISSED_SEANCE_LABEL}` : type;
}

/** Ligne de get_monthly_billing, réduite aux champs utilisés pour les statistiques. */
export interface PatientMonthBilling {
    directPayment: boolean;
    total: number;
    /** Montant des séances passées ou du jour : compté comme encaissé pour les patients en paiement direct. */
    elapsedTotal: number;
    /** Séances sans tarif : comptées 0 dans `total` et `elapsedTotal`. */
    missingTariffCount: number;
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
    /** Séances facturées mais pas encore payées. */
    billedUnpaid: number;
    /**
     * Séances ni facturées ni payées. Une séance payée sans être facturée n'est pas à facturer :
     * paid + billedUnpaid + toBill = total, sans compter deux fois une séance facturée et payée.
     */
    toBill: number;
    /** Montant de toutes les séances du mois, en euros. */
    amountTotal: number;
    /**
     * Montant encaissé en euros : en paiement direct, les séances passées ou du jour ;
     * sinon au prorata des séances payées.
     */
    monthTotal: number;
    /** Séances sans tarif : non comptées dans les montants. */
    missingTariffCount: number;
    /** Part des séances facturées, en % (0 sans séance). */
    billingProgress: number;
    /** Part des séances payées, en %, rapportée à toutes les séances du mois (0 sans séance). */
    paymentProgress: number;
}

export function computeBillingStats(rows: readonly PatientMonthBilling[] | undefined): BillingStats {
    let total = 0;
    let billed = 0;
    let paid = 0;
    let monthTotal = 0;
    let amountTotal = 0;
    let missingTariffCount = 0;
    for (const row of rows ?? []) {
        total += row.sessionCount;
        billed += row.sessionCount - row.billableCount;
        paid += row.paidCount;
        amountTotal += row.total;
        missingTariffCount += row.missingTariffCount;
        if (row.directPayment) {
            monthTotal += row.elapsedTotal;
        } else {
            const paidRatio = row.sessionCount > 0 ? row.paidCount / row.sessionCount : 0;
            monthTotal += row.total * paidRatio;
        }
    }
    return {
        total,
        billed,
        paid,
        billedUnpaid: Math.max(billed - paid, 0),
        toBill: total - Math.max(billed, paid),
        amountTotal,
        monthTotal,
        missingTariffCount,
        billingProgress: total > 0 ? (billed / total) * 100 : 0,
        paymentProgress: total > 0 ? (paid / total) * 100 : 0,
    };
}

/** Pourcentage au format français, une décimale au plus ("12,5", "0"). */
export function formatPercent(value: number): string {
    return value.toLocaleString("fr-FR", { maximumFractionDigits: 1 });
}

/**
 * Montant en euros, format français : sans décimales pour un montant rond ("1 234 €"), au
 * centime sinon ("22,50 €"), un tarif pouvant comporter des centimes (étape F2.3).
 */
export function formatEuros(value: number): string {
    const digits = Number.isInteger(Math.round(value * 100) / 100) ? 0 : 2;
    return value.toLocaleString("fr-FR", {
        style: "currency",
        currency: "EUR",
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
    });
}
