import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { Triggers } from "convex-helpers/server/triggers";
import type { DataModel } from "./_generated/dataModel";
import { patientStatusValidator } from "./lib/patientStatus";
import { seanceTypeValidator } from "./lib/seanceType";
import { durationValidator } from "./lib/duration";
import { splitValidator } from "./lib/split";

const triggers = new Triggers<DataModel>();

triggers.register("patients", async (ctx, change) => {
    if (change.operation === "delete") {
      // Find all seances associated with the deleted patientId
      for await (const seance of ctx.db.query("seances")
          .filter(q => q.eq(q.field("patientId"), change.id))) {
        // Delete each seance
        await ctx.db.delete(seance._id);
      }
    }
  });

export default defineSchema({
    seances: defineTable({
        patientId: v.id("patients"),
        userId: v.string(),
        date: v.string(),
        time: v.string(),
        duration: durationValidator,
        type: seanceTypeValidator,
        isBilled: v.boolean(),
        isPayed: v.boolean(),
        // Étape 5.5, déploiement 1 : `split` remplace isSplitted/parentSeanceId/childSeanceId,
        // retirés au déploiement 2 une fois backfillSeanceSplit passé (convex/migrateSeanceSplit.ts).
        split: v.optional(splitValidator),
        isSplitted: v.optional(v.boolean()),
        parentSeanceId: v.optional(v.id("seances")),
        childSeanceId: v.optional(v.id("seances")),
    })
    .index("by_date", ["date"])
    .index("by_patient_by_date", ["patientId", "date"])
    .index("by_user_date", ["userId", "date"])
    .index("by_user_patient_date", ["userId", "patientId", "date"]),
    patients: defineTable({
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        DoB: v.string(),
        status: patientStatusValidator,
        directPayment: v.boolean(),
        userId: v.string(),
    })
    .index("by_user", ["userId"]),
    notes: defineTable({
      text: v.string(),
      patientId: v.id("patients"),
      seanceId: v.id("seances"),
      userId: v.string(),
    })
    .index("by_user", ["userId"])
    .index("by_user_patient", ["userId", "patientId"])
    .index("by_seance", ["seanceId"]),
});

