/**
 * Barème unique des séances. Utilisé par convex/seance.ts (totaux mensuels)
 * et app/api/generate-invoice (facture PDF) : toute modification de prix se fait ici.
 */
export const PRICES = {
  "Bilan": 160,
  "Bilan d'évolution": 120,
  "Suivi": {
    "30": { new: 27, regular: 26 },
    "45": { new: 40, regular: 37 },
  },
} as const;

/** Renvoie le prix en euros, ou `null` si le couple type/durée n'est pas tarifé (ex. séance scindée à 15 min). */
export function getSeancePrice(type: string, duration: string | number, isNew: boolean): number | null {
  const entry = (PRICES as Record<string, unknown>)[type];
  if (typeof entry === "number") return entry;
  if (entry && typeof entry === "object") {
    const byDuration = (entry as Record<string, { new: number; regular: number }>)[String(duration)];
    if (byDuration) return isNew ? byDuration.new : byDuration.regular;
  }
  return null;
}
