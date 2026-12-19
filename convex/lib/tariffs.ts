import { v, type Infer } from "convex/values";
import { PRICES } from "@/lib/pricing";

/**
 * Tarifs par compte (étape F2.1 de docs/feature-proposals.md). Une ligne par type de séance et
 * par durée ; `duration` absente pour un prix forfaitaire (Bilan, Bilan d'évolution).
 * `type` est un libellé libre : les types de séance s'ouvriront à l'étape F2.4.
 * Une ligne utilisée n'est jamais supprimée, elle est archivée (`archived: true`) et continue
 * de tarifer les anciennes séances.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const tariffFields = {
    userId: v.string(),
    type: v.string(),
    duration: v.optional(v.number()),
    priceNew: v.number(),
    priceRegular: v.number(),
    archived: v.optional(v.boolean()),
};

export const tariffRowValidator = v.object({
    type: tariffFields.type,
    duration: tariffFields.duration,
    priceNew: tariffFields.priceNew,
    priceRegular: tariffFields.priceRegular,
});

/** Une ligne de tarif sans propriétaire ni archivage : la forme des tarifs par défaut. */
export type TariffRow = Infer<typeof tariffRowValidator>;

/**
 * Tarifs par défaut, tirés de `PRICES` (lib/pricing.ts) : 4 lignes aujourd'hui (Bilan,
 * Bilan d'évolution, Suivi 30, Suivi 45). Un prix forfaitaire vaut pour un nouveau patient
 * comme pour un patient suivi. Utilisés par convex/migrateTariffs.ts (backfill).
 */
export function defaultTariffs(): TariffRow[] {
    const rows: TariffRow[] = [];
    for (const [type, entry] of Object.entries(PRICES)) {
        if (typeof entry === "number") {
            rows.push({ type, priceNew: entry, priceRegular: entry });
            continue;
        }
        for (const [duration, prices] of Object.entries(entry)) {
            rows.push({ type, duration: Number(duration), priceNew: prices.new, priceRegular: prices.regular });
        }
    }
    return rows;
}
