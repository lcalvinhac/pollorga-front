import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Triggers } from "convex-helpers/server/triggers";
import { DataModel, Id } from "./_generated/dataModel";
import { customCtx, customMutation } from "convex-helpers/server/customFunctions";
import { minutesToTime, timeToMinutes } from "@/lib/utils";
import { CarTaxiFront } from "lucide-react";

const triggers = new Triggers<DataModel>();

export interface SeanceCount {
    [type: string]: number;
}

// Add these constants at the top of the file
const PRICES = {
  "Bilan": 160,
  "Bilan d'évolution": 120,
  "Suivi": {
    "30": { true: 27, false: 26 },
    "45": { true: 40, false: 37 }
  },
} as const;

function calculateSeancePrice(type: string, duration: string, isNew: boolean): number {
  if (type in PRICES) {
    const priceType = type as keyof typeof PRICES;
    if (typeof PRICES[priceType] === 'object') {
      return (PRICES[priceType] as any)[duration][String(isNew)];
    }
    return PRICES[priceType] as number;
  }
  return 0;
}

// Add trigger to update patient status when seances change
triggers.register("seances", async (ctx, change) => {
  if (change.operation === "insert") {
    // When a seance is created, set patient status to active
    const seance = change.newDoc;
    await ctx.db.patch(seance.patientId, { status: "active" });
  } else if (change.operation === "delete") {
    // When a seance is deleted, check if it was the last one
    const seance = change.oldDoc;
    const remainingSeances = await ctx.db
      .query("seances")
      .filter((q) => q.eq(q.field("patientId"), seance.patientId))
      .collect();

    if (remainingSeances.length === 0) {
      // If no seances left, set patient status to pending
      await ctx.db.patch(seance.patientId, { status: "pending" });
    }
  }
});

// Update the create mutation to use the trigger
export const customCreate = customMutation(mutation, customCtx(triggers.wrapDB));
export const create = customCreate({
    args: {
        patientId: v.id("patients"),
        date: v.string(),
        time: v.string(),
        duration: v.string(),
        type: v.string()
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new Error("Unauthorized!")
        }

        try {
            const existingSeance = await ctx.db
                .query("seances")
                .filter((q) =>
                    q.and(
                        q.eq(q.field("date"), args.date),
                        q.eq(q.field("time"), args.time),
                    )
                )
                .first();

            if (existingSeance) {
                throw new Error("Time slot already booked");
            }
            const patient = await ctx.db.get(args.patientId);
            if (!patient) throw new Error("Patient not found");

            const seance = await ctx.db.insert("seances", {
                patientId: args.patientId,
                date: args.date,
                time: args.time,
                duration: args.duration,
                type: args.type,
                isBilled: false,
                isPayed: patient.directPayment,
                isSplitted: false,
                userId: identity.subject
            })

            return seance

        } catch (error) {
            console.log(error)
        }
    }
});

// Update the remove mutation to use the trigger
export const customRemove = customMutation(mutation, customCtx(triggers.wrapDB));
export const remove = customRemove({
    args: {id: v.id("seances")},
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new Error("Unauthorized!")
        }
        await ctx.db.delete(args.id)
    }
})

export const update_billing_status = mutation({
    args: {
        patientId: v.id("patients"),
        month: v.number(),
        year: v.number(),
        isPayed: v.boolean(),
    },
    handler: async (ctx, args) => {
        const startOfMonth = `${args.year}-${String(args.month).padStart(2, "0")}-01`;
        const lastDayOfMonth = new Date(args.year, args.month, 0).getDate(); // Get last day of month
        const endOfMonth = `${args.year}-${String(args.month).padStart(2, "0")}-${String(lastDayOfMonth).padStart(2, "0")}`;

        const seances = await ctx.db
            .query("seances")
            .withIndex("by_patient_by_date")
            .filter((q) =>
                q.and(
                    q.eq(q.field("patientId"), args.patientId),
                    q.gte(q.field("date"), startOfMonth),
                    q.lte(q.field("date"), endOfMonth),
                )
            )
            .collect();


        const updatePromises = seances.map(seance =>
            ctx.db.patch(seance._id, {
                isPayed: args.isPayed,
            })
        )
        await Promise.all(updatePromises);

        return {
            success: true,
            updatedCount: seances.length,
            message: `${seances.length} séances on été mise à jour pour le patient ${args.patientId}`
        }
    }
})

export const update_billing = mutation({
    args: {
        id: v.id("seances"),
        isBilled: v.boolean()
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new Error("Unauthorized!")
        }
        try {
            await ctx.db.patch(args.id, {
                isBilled: args.isBilled,
                isPayed: false
            });
        } catch (error) {
            console.log(error)
        }
    }
});

export const update_date = mutation({
    args: {
        id: v.id("seances"),
        date: v.string(),
        time: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new Error("Unauthorized!")
        }

        try {
            const isTimeSlotTaken = await ctx.db
                .query("seances")
                .filter((q) =>
                    q.and(
                        q.eq(q.field("date"), args.date),
                        q.eq(q.field("time"), args.time),
                        q.neq(q.field("_id"), args.id) // Exclude current seance
                    )
                )
                .first();

            if (isTimeSlotTaken) {
                throw new Error("Time slot already booked");
            }

            await ctx.db.patch(args.id, {
                date: args.date,
                time: args.time,
            });
        } catch (error) {
            console.log(error)
        }
    }
});

export const get_by_id = query({
    args: {
        id: v.id("seances")
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        return await ctx.db.query("seances").filter((q) => q.and(q.eq(q.field("_id"), args.id), q.eq(q.field("userId"), identity.subject))).first();
    }
})

export const get_by_date = query({
    args: {
        date: v.string()
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const seances = await ctx.db.query("seances").filter((q) => q.and(q.eq(q.field("date"), args.date), q.eq(q.field("userId"), identity.subject))).collect();
        return seances;
    }
})

export const get_last_seance = query({
    args: {
        id: v.id("patients")
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const currentDate = new Date().toISOString().split("T")[0];
        const seance = await ctx.db
            .query("seances")
            .withIndex("by_date")
            .filter((q) =>
                q.and(
                    q.eq(q.field("patientId"), args.id),
                    q.lte(q.field("date"), currentDate),
                    q.eq(q.field("userId"), identity.subject)
                )
            )
            .order("desc")
            .first();
        return seance;
    }
});

export const seance_counts_by_date = query({
    args: {
        date: v.string()
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const seances = await ctx.db.query("seances").filter((q) => q.and(q.eq(q.field("date"), args.date), q.eq(q.field("userId"), identity.subject))).collect();
        const countByType: SeanceCount = seances.reduce((acc, seance) => {
            acc[seance.type] = (acc[seance.type] || 0) + 1;
            return acc
        }, {} as SeanceCount);
        return countByType;
    }
})

export const seance_by_patient_id = query({
    args: {
        id: v.id("patients")
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const seances = await ctx.db.query("seances").withIndex("by_date").order("desc").filter((q) => q.and(q.eq(q.field("patientId"), args.id), q.eq(q.field("userId"), identity.subject))).collect();
        return seances;
    }
})

export const monthly_seance_by_patient_id = query({
    args: {
        id: v.id("patients"),
        month: v.optional(v.number()),
        year: v.optional(v.number()),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const targetDate = new Date();
        const year = args.year ?? targetDate.getFullYear();
        const month = args.month ?? targetDate.getMonth() + 1;
        const startOfMonth = `${year}-${String(month).padStart(2, "0")}-01`;
        const endOfMonth = new Date(year, month, 0)
            .toISOString()
            .split("T")[0];
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_date")
            .filter((q) =>
                q.and(
                    q.eq(q.field("patientId"), args.id),
                    q.gte(q.field("date"), startOfMonth),
                    q.lte(q.field("date"), endOfMonth),
                    q.eq(q.field("userId"), identity.subject)
                )
            )
            .order("asc")
            .collect();
        return seances;
    }
})

export const get_patient_next = query({
    args: {
        id: v.id("patients")
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const currentDate = new Date().toISOString().split("T")[0];
        const seance = await ctx.db.query("seances")
        .filter((q) =>
            q.and(
                q.eq(q.field("patientId"), args.id),
                q.gt(q.field("date"), currentDate),
                q.eq(q.field("userId"), identity.subject)
            )
        )
        .order("asc")
        .first();
        return seance?.date;
    },
})

export const split_seance = mutation({
    args: {
        id: v.id("seances"),
        newDuration: v.string(),
        newDate: v.string(),
        newTime: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new Error("Unauthorized!")
        }

        try {
            const originalSeance = await ctx.db.get(args.id);
            if (!originalSeance) throw new Error("Seance not found");

            // Create new seance for the remaining duration
            const newSeance = await ctx.db.insert("seances", {
                patientId: originalSeance.patientId,
                date: args.newDate,
                time: args.newTime,
                duration: args.newDuration,
                type: originalSeance.type,
                isBilled: false,
                isPayed: false,
                isSplitted: true,
                parentSeanceId: args.id,
                userId: identity.subject
            });

            // Update original seance's duration and split status
            const originalDuration = parseInt(originalSeance.duration);
            const newDurationValue = parseInt(args.newDuration);
            await ctx.db.patch(args.id, {
                duration: (originalDuration - newDurationValue).toString(),
                isSplitted: true,
                childSeanceId: newSeance
            });

            return { original: args.id, new: newSeance };
        } catch (error) {
            console.log(error);
            throw error;
        }
    }
});

export const check_time_slot = mutation({
    args: {
        date: v.string(),
        time: v.string(),
        duration: v.string(),
    },
    handler: async (ctx, args) => {
        const seances = await ctx.db
            .query("seances")
            .filter((q) => q.eq(q.field("date"), args.date))
            .collect();

        const requestedStartTime = timeToMinutes(args.time);
        const requestedEndTime = requestedStartTime + parseInt(args.duration);

        for (const seance of seances) {
            const existingStartTime = timeToMinutes(seance.time);
            const existingEndTime = existingStartTime + parseInt(seance.duration);

            if (!(requestedEndTime <= existingStartTime || requestedStartTime >= existingEndTime)) {
                const patient = await ctx.db.get(seance.patientId);
                return {
                    result: true,
                    startTime: minutesToTime(existingStartTime),
                    endTime: minutesToTime(existingEndTime),
                    patientName: `${patient?.firstName} ${patient?.lastName}`,
                };
            }
        }
        return {
            result: false,
        }
    }
});

export const get_monthly_billing = query({
  args: {
    month: v.optional(v.number()),
    year: v.optional(v.number())
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized!");
    const today = new Date();
    const year = args.year ?? today.getFullYear();
    const month = args.month ?? today.getMonth() + 1;

    const startOfMonth = `${year}-${String(month).padStart(2, "0")}-01`;
    const endOfMonth = new Date(year, month, 0)
      .toISOString()
      .split("T")[0];

    const seances = await ctx.db
      .query("seances")
      .withIndex("by_date")
      .filter((q) =>
        q.and(
          q.gte(q.field("date"), startOfMonth),
          q.lte(q.field("date"), endOfMonth),
          q.eq(q.field("parentSeanceId"), undefined),
          q.eq(q.field("userId"), identity.subject)
        )
      )
      .collect();

    // Group seances by patient
    const patientSeances = new Map<string, typeof seances>();
    for (const seance of seances) {
      const patientId = seance.patientId;
      if (!patientSeances.has(patientId)) {
        patientSeances.set(patientId, []);
      }
      patientSeances.get(patientId)!.push(seance);
    }

    // Fetch patient information for all relevant patients
    const results = await Promise.all(
      Array.from(patientSeances.entries()).map(async ([patientId, sessions]) => {
        const patient = await ctx.db.get(patientId as Id<"patients">);
        if (!patient) return null;

        const total = sessions.reduce((sum, seance) =>
          sum + calculateSeancePrice(seance.type, seance.duration, patient.status === "new"), 0
        );

        return {
          patientId,
          patientName: `${patient.firstName} ${patient.lastName}`,
          directPayment: patient.directPayment,
          seances: sessions,
          total,
          sessionCount: sessions.length,
          billableCount: sessions.filter(s => !s.isBilled).length,
          paidCount: sessions.filter(s => s.isPayed).length,
        };
      })
    );

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  },
});