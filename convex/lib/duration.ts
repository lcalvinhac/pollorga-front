import { ConvexError, v } from "convex/values";

/**
 * Durée d'une séance, en minutes (étape 5.4 de docs/upgrade-plan.md).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const durationValidator = v.number();

/** Renvoie `minutes` ou lève une ConvexError si ce n'est pas un entier strictement positif. */
export function assertValidDuration(minutes: number): number {
    if (!Number.isInteger(minutes) || minutes <= 0) {
        throw new ConvexError("Durée invalide");
    }
    return minutes;
}
