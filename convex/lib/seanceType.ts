import { v, type Infer } from "convex/values";
import type { PRICES } from "@/lib/pricing";

/**
 * Types de séance historiques (étape 5.3 de docs/upgrade-plan.md) : les clés de PRICES.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const SEANCE_TYPES = ["Bilan", "Bilan d'évolution", "Suivi"] as const;

/**
 * Étape F2.4 de docs/feature-proposals.md : `seances.type` est un libellé libre, celui d'un
 * tarif du compte (table `tariffs`). Les 3 types historiques restent valides : aucune migration.
 */
export const seanceTypeValidator = v.string();

export type SeanceType = (typeof SEANCE_TYPES)[number];

export function isSeanceType(value: unknown): value is SeanceType {
    return typeof value === "string" && (SEANCE_TYPES as readonly string[]).includes(value);
}

// Échoue à la compilation si PRICES gagne ou perd un type sans que la liste suive.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AssertTrue<T extends true> = T;
export type SeanceTypeMatchesPrices = AssertTrue<Equals<SeanceType, keyof typeof PRICES>>;
export type SeanceTypeIsString = AssertTrue<Equals<Infer<typeof seanceTypeValidator>, string>>;
