import { v, type Infer } from "convex/values";
import type { DatabaseReader } from "../_generated/server";
import { PRICES, type Tariff } from "@/lib/pricing";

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
 * comme pour un patient suivi. Utilisés par convex/migrateTariffs.ts (backfill) et par
 * readTariffs pour un compte qui n'a encore aucune ligne.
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

/** Ligne de tarif renvoyée au client pour la tarification : `archived` compris (étape F2.2). */
export const pricingTariffValidator = v.object({
    type: tariffFields.type,
    duration: tariffFields.duration,
    priceNew: tariffFields.priceNew,
    priceRegular: tariffFields.priceRegular,
    archived: tariffFields.archived,
});

/**
 * Tarifs de `userId` pour calculer un prix (étape F2.2), archivés compris : un tarif archivé
 * tarife toujours les anciennes séances. Un compte sans aucune ligne (nouveau compte, ou
 * backfill de convex/migrateTariffs.ts pas encore passé) reçoit les tarifs par défaut.
 * Une seule lecture par appel : à passer tel quel à getSeancePrice (lib/pricing.ts).
 */
export async function readTariffs(db: DatabaseReader, userId: string): Promise<Tariff[]> {
    const rows = await db
        .query("tariffs")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
    if (rows.length === 0) return defaultTariffs();
    // Sans clé à `undefined` : la liste est aussi renvoyée telle quelle par tariffs.for_pricing.
    return rows.map(({ type, duration, priceNew, priceRegular, archived }) => ({
        type,
        priceNew,
        priceRegular,
        ...(duration !== undefined && { duration }),
        ...(archived !== undefined && { archived }),
    }));
}
