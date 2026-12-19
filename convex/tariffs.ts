import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { requireUserId } from "./lib/auth";
import { tariffCategoryOf } from "@/lib/pricing";
import {
    TARIFFS_PER_ACCOUNT_MAX,
    assertConsistentType,
    assertValidPrice,
    assertValidTariffDuration,
    defaultTariffs,
    normalizeTariffType,
    pricingTariffValidator,
    readTariffs,
    sameTariffKey,
    seedTariffs,
    tariffCategoryValidator,
    tariffEntryValidator,
} from "./lib/tariffs";

/**
 * Tarifs du compte connecté pour calculer les prix (étape F2.2 de docs/feature-proposals.md),
 * archivés compris, ou les tarifs par défaut s'il n'en a aucun. Lu par /api/generate-invoice
 * avec le jeton de l'utilisateur : la facture et get_monthly_billing (convex/seance.ts)
 * tarifent avec les mêmes lignes (readTariffs, convex/lib/tariffs.ts). Lu aussi par la prise de
 * rendez-vous (types et durées actifs) et par l'agenda (catégorie, donc couleur) : étape F2.4.
 */
export const for_pricing = query({
    args: {},
    returns: v.array(pricingTariffValidator),
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        return await readTariffs(ctx.db, userId);
    },
});

/**
 * Tarifs du compte connecté pour la section « Tarifs » des paramètres (étape F2.3), archivés
 * compris, triés par type puis durée (forfait d'abord). Un compte sans aucune ligne reçoit les
 * tarifs par défaut avec `_id: null` : ce sont ceux qui le facturent (readTariffs), et sa
 * première modification les enregistre (seedTariffs). Les mutations désignent une ligne par son
 * type et sa durée, pas par son id, pour fonctionner aussi dans ce cas.
 */
export const list = query({
    args: {},
    returns: v.array(
        v.object({
            _id: v.union(v.id("tariffs"), v.null()),
            type: v.string(),
            duration: v.optional(v.number()),
            priceNew: v.number(),
            priceRegular: v.number(),
            archived: v.boolean(),
            category: tariffCategoryValidator,
        }),
    ),
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        const rows = await ctx.db
            .query("tariffs")
            .withIndex("by_user", (q) => q.eq("userId", userId))
            .collect();
        const list =
            rows.length > 0
                ? rows.map(({ _id, type, duration, priceNew, priceRegular, archived, category }) => ({
                      _id,
                      type,
                      priceNew,
                      priceRegular,
                      archived: archived === true,
                      category: tariffCategoryOf({ duration, category }),
                      ...(duration !== undefined && { duration }),
                  }))
                : defaultTariffs().map((row) => ({ _id: null, ...row, archived: false, category: tariffCategoryOf(row) }));
        return list.sort(
            (a, b) => a.type.localeCompare(b.type, "fr") || (a.duration ?? -1) - (b.duration ?? -1),
        );
    },
});

/**
 * Crée ou modifie les tarifs d'un type de séance (étape F2.3) : une entrée par durée, ou une
 * seule sans durée pour un prix forfaitaire. Une ligne est désignée par son type et sa durée :
 * si elle existe, ses prix sont mis à jour (et elle est rétablie si elle était archivée), sinon
 * elle est créée. Tout ou rien. Un compte sans aucune ligne reçoit d'abord les tarifs par défaut.
 * `category` (étape F2.4) vaut pour le type entier : elle est écrite sur toutes ses lignes,
 * archivées comprises.
 */
export const upsert = mutation({
    args: {
        type: v.string(),
        entries: v.array(tariffEntryValidator),
        category: tariffCategoryValidator,
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const type = normalizeTariffType(args.type);
        if (args.entries.length === 0) throw new ConvexError("Ajoutez au moins un tarif");
        const { category } = args;
        const entries = args.entries.map((entry) => ({
            type,
            category,
            priceNew: assertValidPrice(entry.priceNew),
            priceRegular: assertValidPrice(entry.priceRegular),
            ...(entry.duration !== undefined && { duration: assertValidTariffDuration(entry.duration) }),
        }));
        if (new Set(entries.map((entry) => entry.duration)).size !== entries.length) {
            throw new ConvexError("La même durée est saisie deux fois");
        }

        const rows = await seedTariffs(ctx.db, userId);
        // « suivi » et « Suivi » seraient deux types distincts : on refuse la confusion.
        const homonym = rows.find((row) => row.type !== type && row.type.toLowerCase() === type.toLowerCase());
        if (homonym) {
            throw new ConvexError(`Ce type existe déjà sous le nom « ${homonym.type} »`);
        }
        const activeAfter = [
            ...rows.filter((row) => row.type === type && !row.archived && !entries.some((entry) => sameTariffKey(entry, row))),
            ...entries,
        ];
        assertConsistentType(activeAfter);
        const created = entries.filter((entry) => !rows.some((row) => sameTariffKey(row, entry))).length;
        if (rows.length + created > TARIFFS_PER_ACCOUNT_MAX) {
            throw new ConvexError(`Pas plus de ${TARIFFS_PER_ACCOUNT_MAX} tarifs par compte`);
        }

        for (const entry of entries) {
            const existing = rows.find((row) => sameTariffKey(row, entry));
            if (existing) {
                await ctx.db.patch(existing._id, {
                    priceNew: entry.priceNew,
                    priceRegular: entry.priceRegular,
                    category,
                    archived: undefined,
                });
            } else {
                await ctx.db.insert("tariffs", { userId, ...entry });
            }
        }
        // Les autres durées du type prennent la même catégorie : une seule couleur par type.
        for (const row of rows) {
            if (row.type === type && row.category !== category && !entries.some((entry) => sameTariffKey(entry, row))) {
                await ctx.db.patch(row._id, { category });
            }
        }
        return null;
    },
});

/**
 * Archive ou rétablit un tarif (étape F2.3). Un tarif n'est jamais supprimé : archivé, il
 * n'est plus proposé mais tarife toujours les anciennes séances (getSeancePrice, lib/pricing.ts).
 */
export const archive = mutation({
    args: {
        type: v.string(),
        duration: v.optional(v.number()),
        archived: v.boolean(),
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const rows = await seedTariffs(ctx.db, userId);
        const target = rows.find((row) => sameTariffKey(row, args));
        if (!target) throw new ConvexError("Tarif introuvable");
        if (!args.archived) {
            assertConsistentType([
                ...rows.filter((row) => row.type === target.type && !row.archived && row._id !== target._id),
                target,
            ]);
        }
        await ctx.db.patch(target._id, { archived: args.archived ? true : undefined });
        return null;
    },
});
