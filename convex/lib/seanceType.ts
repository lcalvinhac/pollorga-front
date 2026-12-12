import { v, type Infer } from "convex/values";
import type { PRICES } from "@/lib/pricing";

/**
 * Types de séance possibles (étape 5.3 de docs/upgrade-plan.md) : les clés de PRICES.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const SEANCE_TYPES = ["Bilan", "Bilan d'évolution", "Suivi"] as const;

export const seanceTypeValidator = v.union(
    v.literal("Bilan"),
    v.literal("Bilan d'évolution"),
    v.literal("Suivi"),
);

export type SeanceType = Infer<typeof seanceTypeValidator>;

export function isSeanceType(value: unknown): value is SeanceType {
    return typeof value === "string" && (SEANCE_TYPES as readonly string[]).includes(value);
}

// Échoue à la compilation si PRICES gagne ou perd un type sans que le validateur suive.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AssertTrue<T extends true> = T;
export type SeanceTypeMatchesPrices = AssertTrue<Equals<SeanceType, keyof typeof PRICES>>;
export type SeanceTypesListMatches = AssertTrue<Equals<SeanceType, (typeof SEANCE_TYPES)[number]>>;
