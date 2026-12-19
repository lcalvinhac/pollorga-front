import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireUserId } from "./lib/auth";
import { pricingTariffValidator, readTariffs } from "./lib/tariffs";

/**
 * Tarifs du compte connecté pour calculer les prix (étape F2.2 de docs/feature-proposals.md),
 * archivés compris, ou les tarifs par défaut s'il n'en a aucun. Lu par /api/generate-invoice
 * avec le jeton de l'utilisateur : la facture et get_monthly_billing (convex/seance.ts)
 * tarifent avec les mêmes lignes (readTariffs, convex/lib/tariffs.ts).
 */
export const for_pricing = query({
    args: {},
    returns: v.array(pricingTariffValidator),
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        return await readTariffs(ctx.db, userId);
    },
});
