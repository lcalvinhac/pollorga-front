import { ConvexError, v } from "convex/values";

/**
 * Durée d'une séance en minutes (étape 5.4 de docs/upgrade-plan.md).
 * Déploiement 1 : les arguments acceptent encore une chaîne ("30") pour les onglets
 * ouverts avant la mise à jour ; les mutations n'écrivent plus que des nombres.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const durationArgValidator = v.union(v.string(), v.number());

/** "30" ou 30 -> 30. Lève une ConvexError si la valeur n'est pas un entier strictement positif. */
export function toDurationMinutes(value: string | number): number {
    const minutes = typeof value === "number" ? value : /^\s*\d+\s*$/.test(value) ? Number(value) : NaN;
    if (!Number.isInteger(minutes) || minutes <= 0) {
        throw new ConvexError("Durée invalide");
    }
    return minutes;
}
