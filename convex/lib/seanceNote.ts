import { v, type Infer } from "convex/values";
import type { DatabaseReader } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

/**
 * Note d'une séance réduite à ce qu'affichent l'agenda et la liste des patients.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const seanceNoteSummaryValidator = v.union(
    v.object({ _id: v.id("notes"), text: v.string() }),
    v.null(),
);
export type SeanceNoteSummary = Infer<typeof seanceNoteSummaryValidator>;

/** Note de la séance `seanceId` appartenant à `userId`, ou null. */
export async function getSeanceNoteSummary(
    db: DatabaseReader,
    userId: string,
    seanceId: Id<"seances">,
): Promise<SeanceNoteSummary> {
    const note = await db
        .query("notes")
        .withIndex("by_seance", (q) => q.eq("seanceId", seanceId))
        .filter((q) => q.eq(q.field("userId"), userId))
        .first();
    return note ? { _id: note._id, text: note.text } : null;
}
