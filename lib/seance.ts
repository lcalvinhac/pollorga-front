/**
 * Helpers purs sur les séances, partagés par le frontend et convex/.
 * Aucun import d'exécution : ce module peut entrer dans le bundle Convex.
 */

import type { PRICES } from "./pricing";

/** Durée fixe d'un Bilan ou d'un Bilan d'évolution, en minutes (2h30). */
export const BILAN_DURATION = 150;

/** Durées proposées pour une séance de suivi, en minutes (les durées tarifées de PRICES.Suivi). */
export const SUIVI_DURATIONS = [30, 45] as const;

// Échoue à la compilation si PRICES.Suivi gagne ou perd une durée sans que SUIVI_DURATIONS suive.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AssertTrue<T extends true> = T;
export type SuiviDurationsMatchPrices = AssertTrue<
    Equals<`${(typeof SUIVI_DURATIONS)[number]}`, keyof (typeof PRICES)["Suivi"]>
>;

/** Bilan ou Bilan d'évolution : durée fixe, pas de choix de durée à la création. */
export function isBilanType(type: string): type is "Bilan" | "Bilan d'évolution" {
    return type === "Bilan" || type === "Bilan d'évolution";
}

/** Tri chronologique : date puis heure ("YYYY-MM-DD", "HH:MM"). */
export function compareSeanceDateTime(
    a: { date: string; time: string },
    b: { date: string; time: string },
): number {
    return a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
}
