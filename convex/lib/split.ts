import { v, type Infer } from "convex/values";
import type { Doc } from "../_generated/dataModel";

/**
 * État de scission d'une séance (étape 5.5 de docs/upgrade-plan.md). Champ absent : séance non scindée.
 * - "original" : la séance d'origine, raccourcie ; `partId` est la partie reportée.
 * - "part" : la partie reportée ; `originalId` est la séance d'origine.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Il n'importe que `convex/values`, il peut donc être importé côté client.
 */
export const splitValidator = v.union(
    v.object({ role: v.literal("original"), partId: v.id("seances") }),
    v.object({ role: v.literal("part"), originalId: v.id("seances") }),
);

export type SeanceSplit = Infer<typeof splitValidator>;

/** Anciens champs à retirer d'un document en écrivant `split` (retirés du schéma au déploiement 2). */
export const LEGACY_SPLIT_UNSET = { isSplitted: undefined, parentSeanceId: undefined, childSeanceId: undefined };

type SplitFields = Pick<Doc<"seances">, "split" | "parentSeanceId" | "childSeanceId">;

/**
 * Lit l'état de scission, nouveau champ `split` ou, tant que la migration n'est pas finie,
 * anciens champs `childSeanceId` / `parentSeanceId` (déploiement 1 de l'étape 5.5).
 */
export function seanceSplit(seance: SplitFields): SeanceSplit | undefined {
    if (seance.split) return seance.split;
    if (seance.childSeanceId) return { role: "original", partId: seance.childSeanceId };
    if (seance.parentSeanceId) return { role: "part", originalId: seance.parentSeanceId };
    return undefined;
}

/** Id de l'autre moitié d'une séance scindée, ou `undefined`. */
export function splitTwinId(split: SeanceSplit | undefined) {
    if (!split) return undefined;
    return split.role === "original" ? split.partId : split.originalId;
}
