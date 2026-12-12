import { v, type Infer } from "convex/values";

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

/** Id de l'autre moitié d'une séance scindée, ou `undefined`. */
export function splitTwinId(split: SeanceSplit | undefined) {
    if (!split) return undefined;
    return split.role === "original" ? split.partId : split.originalId;
}
