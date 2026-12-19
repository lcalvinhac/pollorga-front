import { ConvexError, v, type Infer } from "convex/values";
import type { DatabaseReader, DatabaseWriter } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { PRICES, tariffCategoryOf, type Tariff } from "@/lib/pricing";

/**
 * Tarifs par compte (étape F2.1 de docs/feature-proposals.md). Une ligne par type de séance et
 * par durée ; `duration` absente pour un prix forfaitaire (Bilan, Bilan d'évolution).
 * `type` est un libellé libre, celui de `seances.type` (étape F2.4). `category` (étape F2.4) donne
 * la couleur du type dans l'agenda ; absente sur les lignes plus anciennes : tariffCategoryOf
 * (lib/pricing.ts) la déduit, sans migration.
 * Une ligne utilisée n'est jamais supprimée, elle est archivée (`archived: true`) et continue
 * de tarifer les anciennes séances.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
/** Catégorie d'un type de séance (étape F2.4) : TARIFF_CATEGORIES de lib/pricing.ts. */
export const tariffCategoryValidator = v.union(v.literal("bilan"), v.literal("suivi"));

export const tariffFields = {
    userId: v.string(),
    type: v.string(),
    duration: v.optional(v.number()),
    priceNew: v.number(),
    priceRegular: v.number(),
    archived: v.optional(v.boolean()),
    category: v.optional(tariffCategoryValidator),
};

export const tariffRowValidator = v.object({
    type: tariffFields.type,
    duration: tariffFields.duration,
    priceNew: tariffFields.priceNew,
    priceRegular: tariffFields.priceRegular,
    category: tariffFields.category,
});

/** Une ligne de tarif sans propriétaire ni archivage : la forme des tarifs par défaut. */
export type TariffRow = Infer<typeof tariffRowValidator>;

/**
 * Tarifs par défaut, tirés de `PRICES` (lib/pricing.ts) : 4 lignes aujourd'hui (Bilan,
 * Bilan d'évolution, Suivi 30, Suivi 45). Un prix forfaitaire vaut pour un nouveau patient
 * comme pour un patient suivi ; c'est un bilan, un prix par durée un suivi. Utilisés par convex/migrateTariffs.ts (backfill) et par
 * readTariffs pour un compte qui n'a encore aucune ligne.
 */
export function defaultTariffs(): TariffRow[] {
    const rows: TariffRow[] = [];
    for (const [type, entry] of Object.entries(PRICES)) {
        if (typeof entry === "number") {
            rows.push({ type, priceNew: entry, priceRegular: entry, category: "bilan" });
            continue;
        }
        for (const [duration, prices] of Object.entries(entry)) {
            rows.push({ type, duration: Number(duration), priceNew: prices.new, priceRegular: prices.regular, category: "suivi" });
        }
    }
    return rows;
}

/**
 * Ligne de tarif renvoyée au client : `archived` compris (étape F2.2), et `category` (étape F2.4)
 * pour la couleur des séances et la liste des types proposés à la réservation.
 */
export const pricingTariffValidator = v.object({
    type: tariffFields.type,
    duration: tariffFields.duration,
    priceNew: tariffFields.priceNew,
    priceRegular: tariffFields.priceRegular,
    archived: tariffFields.archived,
    category: tariffFields.category,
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
    return rows.map(({ type, duration, priceNew, priceRegular, archived, category }) => ({
        type,
        priceNew,
        priceRegular,
        category: tariffCategoryOf({ duration, category }),
        ...(duration !== undefined && { duration }),
        ...(archived !== undefined && { archived }),
    }));
}

/** Longueur maximale du libellé d'un type de séance (étape F2.3). */
export const TARIFF_TYPE_MAX_LENGTH = 60;
/** Prix maximal d'une ligne de tarif, en euros. */
export const TARIFF_PRICE_MAX = 10000;
/** Durée maximale d'une ligne de tarif, en minutes (10 h). */
export const TARIFF_DURATION_MAX = 600;
/** Nombre maximal de lignes de tarif par compte, archivées comprises. */
export const TARIFFS_PER_ACCOUNT_MAX = 100;

/** Une ligne saisie dans les paramètres : durée absente pour un prix forfaitaire. */
export const tariffEntryValidator = v.object({
    duration: tariffFields.duration,
    priceNew: tariffFields.priceNew,
    priceRegular: tariffFields.priceRegular,
});

export type TariffEntry = Infer<typeof tariffEntryValidator>;

/** Libellé sans espaces superflus, ou ConvexError s'il est vide ou trop long. */
export function normalizeTariffType(type: string): string {
    const normalized = type.trim().replace(/\s+/g, " ");
    if (!normalized) throw new ConvexError("Indiquez le type de séance");
    if (normalized.length > TARIFF_TYPE_MAX_LENGTH) {
        throw new ConvexError(`Le type de séance ne doit pas dépasser ${TARIFF_TYPE_MAX_LENGTH} caractères`);
    }
    return normalized;
}

/** Prix en euros, au centime près, entre 0 et TARIFF_PRICE_MAX, sinon ConvexError. */
export function assertValidPrice(price: number): number {
    const cents = price * 100;
    if (!Number.isFinite(price) || price < 0 || price > TARIFF_PRICE_MAX || Math.abs(cents - Math.round(cents)) > 1e-6) {
        throw new ConvexError(`Prix invalide : un montant en euros entre 0 et ${TARIFF_PRICE_MAX}, au centime près`);
    }
    return Math.round(cents) / 100;
}

/** Durée d'une ligne de tarif : entier de minutes entre 1 et TARIFF_DURATION_MAX, sinon ConvexError. */
export function assertValidTariffDuration(duration: number): number {
    if (!Number.isInteger(duration) || duration <= 0 || duration > TARIFF_DURATION_MAX) {
        throw new ConvexError(`Durée invalide : un nombre entier de minutes entre 1 et ${TARIFF_DURATION_MAX}`);
    }
    return duration;
}

/** Même type et même durée (une durée absente ne correspond qu'à une durée absente). */
export function sameTariffKey(
    a: { type: string; duration?: number },
    b: { type: string; duration?: number },
): boolean {
    return a.type === b.type && a.duration === b.duration;
}

/**
 * Lignes de tarif de `userId`, avec leurs ids. Un compte qui n'en a encore aucune (nouveau
 * compte, ou backfill de convex/migrateTariffs.ts pas encore passé) reçoit d'abord les tarifs
 * par défaut (defaultTariffs) : sa première modification part de ce qu'il voyait dans les
 * paramètres et que readTariffs utilisait pour la facturation.
 */
export async function seedTariffs(db: DatabaseWriter, userId: string): Promise<Doc<"tariffs">[]> {
    const rows = await db
        .query("tariffs")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
    if (rows.length > 0) return rows;
    for (const row of defaultTariffs()) {
        await db.insert("tariffs", { userId, ...row });
    }
    return await db
        .query("tariffs")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
}

/**
 * Refuse qu'un type ait à la fois un forfait (sans durée) et des tarifs par durée actifs :
 * la page de réservation ne saurait pas quelle durée proposer. `rows` : les lignes actives du
 * type après la modification.
 */
export function assertConsistentType(rows: readonly { duration?: number }[]): void {
    const flat = rows.some((row) => row.duration === undefined);
    const timed = rows.some((row) => row.duration !== undefined);
    if (flat && timed) {
        throw new ConvexError("Un type de séance a soit un prix forfaitaire, soit des prix par durée, pas les deux");
    }
}

/**
 * Refuse une séance dont le type et la durée ne correspondent à aucun tarif actif du compte
 * (étape F2.4) : un type archivé ou inconnu n'est plus réservable. Un forfait (sans durée)
 * accepte toute durée, puisque son prix n'en dépend pas. `tariffs` : le résultat de readTariffs.
 */
export function assertBookable(tariffs: readonly Tariff[], type: string, duration: number): void {
    const active = tariffs.filter((tariff) => tariff.type === type && !tariff.archived);
    if (active.length === 0) {
        throw new ConvexError(`Type de séance inconnu ou archivé : « ${type} ». Voir Paramètres, section Tarifs`);
    }
    if (!active.some((tariff) => tariff.duration === undefined || tariff.duration === duration)) {
        throw new ConvexError(`Aucun tarif « ${type} » pour une durée de ${duration} min`);
    }
}
