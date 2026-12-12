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

/**
 * Nombre de premières séances d'un patient facturées au tarif « nouveau patient ».
 * Toutes les séances comptent (Bilan compris), triées par date puis heure ; les parties
 * reportées d'une séance scindée (`parentSeanceId`) ne comptent pas. Seul le Suivi a un
 * tarif « nouveau » distinct. Règle appliquée par convex/seance.ts (getNewPatientSeanceIds).
 */
export const NEW_PATIENT_SEANCE_COUNT = 1;

/** Renvoie le prix en euros, ou `null` si le couple type/durée n'est pas tarifé (ex. séance scindée à 15 min). */
export function getSeancePrice(type: string, duration: string | number, isNew: boolean): number | null {
  if (!hasOwnKey(PRICES, type)) return null;
  const entry = PRICES[type];
  if (typeof entry === "number") return entry;
  const durationKey = String(duration);
  if (!hasOwnKey(entry, durationKey)) return null;
  const byDuration = entry[durationKey];
  return isNew ? byDuration.new : byDuration.regular;
}

function hasOwnKey<T extends object>(obj: T, key: PropertyKey): key is keyof T {
  return Object.prototype.hasOwnProperty.call(obj, key);
}
