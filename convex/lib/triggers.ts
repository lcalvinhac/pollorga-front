import { Triggers } from "convex-helpers/server/triggers";
import { customCtx, customMutation } from "convex-helpers/server/customFunctions";
import { mutation } from "../_generated/server";
import type { DataModel } from "../_generated/dataModel";

/**
 * Seule instance de `Triggers` du projet. Les triggers ne s'exécutent que dans les
 * mutations construites avec `mutationWithTriggers`.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
const triggers = new Triggers<DataModel>();

// Suppression d'un patient : supprime ses séances (ce qui déclenche aussi le trigger "seances",
// donc supprime leurs notes). Ses factures (table "invoices") sont conservées : un numéro de
// facture émis ne doit jamais être réutilisé (voir convex/invoices.ts).
triggers.register("patients", async (ctx, change) => {
    if (change.operation === "delete") {
        const seances = ctx.db
            .query("seances")
            .withIndex("by_patient_by_date", (q) => q.eq("patientId", change.id));
        for await (const seance of seances) {
            await ctx.db.delete(seance._id);
        }
    }
});

// Séances : statut du patient ("active" dès qu'il a une séance, "pending" quand il n'en a
// plus) et suppression des notes d'une séance supprimée (pas de note orpheline).
triggers.register("seances", async (ctx, change) => {
    if (change.operation === "insert") {
        await ctx.db.patch(change.newDoc.patientId, { status: "active" });
    } else if (change.operation === "delete") {
        // Avant le test du patient ci-dessous : en cascade depuis le patient, les notes
        // doivent aussi être supprimées.
        const notes = ctx.db
            .query("notes")
            .withIndex("by_seance", (q) => q.eq("seanceId", change.id));
        for await (const note of notes) {
            await ctx.db.delete(note._id);
        }

        const { patientId } = change.oldDoc;
        // Suppression en cascade depuis le patient : il n'existe plus, rien à mettre à jour
        // (sans ce test, `patch` échouerait et annulerait la suppression du patient).
        if ((await ctx.db.get(patientId)) === null) return;
        const remainingSeance = await ctx.db
            .query("seances")
            .withIndex("by_patient_by_date", (q) => q.eq("patientId", patientId))
            .first();
        if (remainingSeance === null) {
            await ctx.db.patch(patientId, { status: "pending" });
        }
    }
});

export const mutationWithTriggers = customMutation(mutation, customCtx(triggers.wrapDB));
