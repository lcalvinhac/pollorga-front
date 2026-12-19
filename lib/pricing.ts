/**
 * Barème par défaut des séances (étape F2.2 de docs/feature-proposals.md) : seulement les
 * tarifs de départ d'un compte (convex/lib/tariffs.ts, defaultTariffs) et ceux d'un compte qui
 * n'a encore aucune ligne dans la table `tariffs`. Les prix facturés viennent de cette table.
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
 * reportées d'une séance scindée (`split.role === "part"`) ne comptent pas. Par défaut, seul le Suivi a un
 * tarif « nouveau » distinct. Valeur par défaut : le praticien la change dans les paramètres
 * (newPatientSeanceCountOf). Règle appliquée par convex/seance.ts (getNewPatientSeanceIds).
 */
export const NEW_PATIENT_SEANCE_COUNT = 1;

/** Valeur maximale du réglage `practitioners.newPatientSeanceCount` (étape F2.3). */
export const NEW_PATIENT_SEANCE_COUNT_MAX = 20;

/**
 * Nombre de séances au tarif « nouveau patient » choisi par le praticien dans les paramètres
 * (`practitioners.newPatientSeanceCount`, étape F2.3), ou NEW_PATIENT_SEANCE_COUNT s'il ne l'a
 * pas réglé. 0 : aucune séance au tarif « nouveau patient ».
 */
export function newPatientSeanceCountOf(
  practitioner: { newPatientSeanceCount?: number } | null | undefined,
): number {
  return practitioner?.newPatientSeanceCount ?? NEW_PATIENT_SEANCE_COUNT;
}

/**
 * Ligne de tarif telle que lue dans la table `tariffs` (sans propriétaire) : `duration` absente
 * pour un prix forfaitaire (Bilan), `archived` pour un tarif retiré qui tarife encore les
 * anciennes séances.
 */
export interface Tariff {
  type: string;
  duration?: number;
  priceNew: number;
  priceRegular: number;
  archived?: boolean;
  category?: TariffCategory;
}

/**
 * Catégorie d'un type de séance (étape F2.4) : elle donne sa couleur dans l'agenda (bleu pour
 * un bilan, or pour un suivi). Validée par `tariffCategoryValidator` (convex/lib/tariffs.ts).
 */
export const TARIFF_CATEGORIES = ["bilan", "suivi"] as const;
export type TariffCategory = (typeof TARIFF_CATEGORIES)[number];

export const TARIFF_CATEGORY_LABELS: Record<TariffCategory, string> = {
  bilan: "Bilan",
  suivi: "Suivi",
};

export function isTariffCategory(value: unknown): value is TariffCategory {
  return typeof value === "string" && (TARIFF_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Catégorie d'une ligne de tarif. `category` est facultatif : une ligne écrite avant l'étape F2.4
 * (backfill de convex/migrateTariffs.ts, tarifs par défaut) n'en a pas. Ces lignes sont les
 * types historiques, où un forfait est un bilan (Bilan, Bilan d'évolution) et un prix par
 * durée un suivi : aucune migration n'est nécessaire.
 */
export function tariffCategoryOf(tariff: { duration?: number; category?: TariffCategory }): TariffCategory {
  return tariff.category ?? (tariff.duration === undefined ? "bilan" : "suivi");
}

/**
 * Catégorie d'un type de séance d'après les tarifs du compte : celle d'un tarif actif du type,
 * sinon d'un tarif archivé. Sans tarif (liste pas encore chargée, type supprimé), celle du
 * tarif par défaut du même nom (PRICES), sinon « suivi ».
 */
export function seanceCategory(tariffs: readonly Tariff[], type: string): TariffCategory {
  const matching = tariffs.filter((tariff) => tariff.type === type);
  const tariff = matching.find((row) => !row.archived) ?? matching[0];
  if (tariff) return tariffCategoryOf(tariff);
  return Object.hasOwn(PRICES, type) && typeof PRICES[type as keyof typeof PRICES] === "number" ? "bilan" : "suivi";
}

/**
 * Prix en euros d'une séance d'après les tarifs du compte, ou `null` si aucun tarif ne
 * correspond (ex. séance scindée à 15 min) : jamais d'exception.
 * Un tarif à durée exacte l'emporte sur un forfait du même type ; à égalité, un tarif actif
 * l'emporte sur un tarif archivé (qui tarife toujours les anciennes séances).
 */
export function getSeancePrice(
  tariffs: readonly Tariff[],
  type: string,
  duration: number,
  isNew: boolean,
): number | null {
  let best: Tariff | null = null;
  let bestRank = Infinity;
  for (const tariff of tariffs) {
    if (tariff.type !== type) continue;
    if (tariff.duration !== undefined && tariff.duration !== duration) continue;
    const rank = (tariff.duration === undefined ? 2 : 0) + (tariff.archived ? 1 : 0);
    if (rank < bestRank) {
      best = tariff;
      bestRank = rank;
    }
  }
  if (!best) return null;
  return isNew ? best.priceNew : best.priceRegular;
}
