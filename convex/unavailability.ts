import { ConvexError, v } from "convex/values";
import type { DatabaseReader } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getOwned, requireUserId } from "./lib/auth";
import { unavailabilityError } from "./lib/unavailability";
import { isValidDate } from "@/lib/time";
import { doc } from "convex-helpers/validators";
import schema from "./schema";

// Fermetures du cabinet (étape F4.2) : congés, jours fériés, formation. Chaque compte ne lit et
// n'écrit que les siennes : le `userId` vient toujours de l'identité, jamais des arguments.

/** Fermetures de `userId` qui touchent [from, to] (dates incluses), triées par début. */
export async function unavailabilityBetween(
    db: DatabaseReader,
    userId: string,
    from: string,
    to: string,
): Promise<Doc<"unavailability">[]> {
    const periods = await db
        .query("unavailability")
        .withIndex("by_user_to", (q) => q.eq("userId", userId).gte("to", from))
        .collect();
    return periods.filter((period) => period.from <= to).sort((a, b) => a.from.localeCompare(b.from));
}

/**
 * Fermetures de l'utilisateur connecté qui touchent [from, to] (dates incluses), chaque borne
 * étant facultative. Avec les deux : l'agenda, pour la semaine affichée. Avec `from` seul :
 * celles qui finissent ce jour-là ou après (Paramètres, `from` = aujourd'hui). Sans : toutes.
 */
export const list = query({
    args: { from: v.optional(v.string()), to: v.optional(v.string()) },
    returns: v.array(doc(schema, "unavailability")),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        if ((args.from !== undefined && !isValidDate(args.from)) || (args.to !== undefined && !isValidDate(args.to))) {
            throw new ConvexError("Période invalide");
        }
        return await unavailabilityBetween(ctx.db, userId, args.from ?? "0000-01-01", args.to ?? "9999-12-31");
    },
});

/** Ajoute une fermeture (jours entiers, `from` et `to` inclus). */
export const create = mutation({
    args: { from: v.string(), to: v.string(), label: v.string() },
    returns: v.id("unavailability"),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const error = unavailabilityError(args);
        if (error) {
            throw new ConvexError(error);
        }
        return await ctx.db.insert("unavailability", {
            userId,
            from: args.from,
            to: args.to,
            label: args.label.trim(),
        });
    },
});

/** Supprime une fermeture de l'utilisateur connecté. Les séances déjà posées ne changent pas. */
export const remove = mutation({
    args: { id: v.id("unavailability") },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "unavailability", args.id, userId);
        await ctx.db.delete(args.id);
        return null;
    },
});
