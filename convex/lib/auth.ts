import { ConvexError } from "convex/values";
import type { Auth } from "convex/server";
import type { DatabaseReader } from "../_generated/server";
import type { Doc, Id, TableNames } from "../_generated/dataModel";

/**
 * Helpers d'authentification partagés par les fonctions Convex.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */

/** Tables dont chaque document appartient à un praticien (champ `userId`). */
export type OwnedTable = {
    [T in TableNames]: Doc<T> extends { userId: string } ? T : never;
}[TableNames];

/**
 * Retourne l'identifiant Clerk (`identity.subject`) de l'utilisateur connecté, ou lève une erreur.
 * Refuse aussi un compte sans double authentification : le modèle JWT « convex » de Clerk
 * porte le claim `two_factor_enabled` (`{{user.two_factor_enabled}}`, voir CLAUDE.md).
 * Un jeton sans ce claim est refusé : configurer le modèle avant de déployer.
 */
export async function requireUserId(ctx: { auth: Auth }): Promise<string> {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
        throw new ConvexError("Non autorisé");
    }
    if (identity.two_factor_enabled !== true) {
        throw new ConvexError("Double authentification requise");
    }
    return identity.subject;
}

/** Message de `getOwned`, par table : l'interface l'affiche tel quel (voir lib/convex-error.ts). */
export const NOT_FOUND: Record<OwnedTable, string> = {
    patients: "Patient introuvable",
    seances: "Séance introuvable",
    notes: "Note introuvable",
    practitioners: "Profil praticien introuvable",
    invoices: "Facture introuvable",
};

/**
 * Charge un document de `table` et vérifie qu'il appartient à `userId`.
 * Un id d'une autre table, un document absent et un document d'un autre utilisateur
 * donnent la même erreur (celle de `table`), pour ne pas révéler l'existence d'un id.
 */
export async function getOwned<T extends OwnedTable>(
    ctx: { db: DatabaseReader },
    table: T,
    id: Id<T>,
    userId: string,
): Promise<Doc<T>> {
    const normalizedId = ctx.db.normalizeId(table, id);
    const doc = normalizedId ? await ctx.db.get(normalizedId) : null;
    if (!doc || doc.userId !== userId) {
        throw new ConvexError(NOT_FOUND[table]);
    }
    return doc;
}
