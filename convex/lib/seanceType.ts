import { v } from "convex/values";

/**
 * Type d'une séance (étape F2.4 de docs/feature-proposals.md) : un libellé libre, celui d'un tarif
 * du compte (table `tariffs`). `seance.create` le vérifie contre les tarifs actifs
 * (assertBookable, convex/lib/tariffs.ts). Les 3 types historiques (Bilan, Bilan d'évolution,
 * Suivi) restent valides : aucune migration.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const seanceTypeValidator = v.string();
