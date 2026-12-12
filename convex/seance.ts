import { ConvexError, v } from "convex/values";
import type { DatabaseReader } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { Triggers } from "convex-helpers/server/triggers";
import type { DataModel, Doc, Id } from "./_generated/dataModel";
import { customCtx, customMutation } from "convex-helpers/server/customFunctions";
import { endOfMonthString, isValidDate, isValidTime, minutesToTime, timeToMinutes } from "@/lib/time";
import { getSeancePrice, NEW_PATIENT_SEANCE_COUNT } from "@/lib/pricing";
import { getOwned, requireUserId } from "./lib/auth";
import { seanceTypeValidator, type SeanceType } from "./lib/seanceType";
import { assertValidDuration, durationValidator } from "./lib/duration";
import { LEGACY_SPLIT_UNSET, seanceSplit, splitTwinId } from "./lib/split";

const triggers = new Triggers<DataModel>();

export type SeanceCount = Partial<Record<SeanceType, number>>;

/** Séance du même praticien qui chevauche [time, time + minutes[ le jour `date`, hors `excludeId`. */
async function findOverlap(
    db: DatabaseReader,
    userId: string,
    date: string,
    time: string,
    minutes: number,
    excludeId?: Id<"seances">,
) {
    const start = timeToMinutes(time);
    const end = start + minutes;
    const sameDay = await db
        .query("seances")
        .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", date))
        .collect();

    return sameDay.find((seance) => {
        if (excludeId && seance._id === excludeId) return false;
        const existingStart = timeToMinutes(seance.time);
        const existingEnd = existingStart + seance.duration;
        return start < existingEnd && end > existingStart;
    }) ?? null;
}

/**
 * Conflit pour la partie reportée d'une séance scindée : une autre séance du praticien,
 * ou la séance d'origine raccourcie (même début, durée restante) si elle est le même jour.
 */
async function findSplitOverlap(
    db: DatabaseReader,
    userId: string,
    original: Doc<"seances">,
    date: string,
    time: string,
    minutes: number,
) {
    const overlap = await findOverlap(db, userId, date, time, minutes, original._id);
    if (overlap || date !== original.date) return overlap;

    const start = timeToMinutes(time);
    const end = start + minutes;
    const remaining = original.duration - minutes;
    const originalStart = timeToMinutes(original.time);
    return start < originalStart + remaining && end > originalStart
        ? { ...original, duration: remaining }
        : null;
}

/**
 * Ids des séances facturées au tarif « nouveau patient » : les NEW_PATIENT_SEANCE_COUNT
 * premières séances du patient (date puis heure), hors parties reportées d'une scission.
 */
async function getNewPatientSeanceIds(
    db: DatabaseReader,
    userId: string,
    patientId: Id<"patients">,
): Promise<Set<Id<"seances">>> {
    const candidates: Doc<"seances">[] = [];
    const seances = db
        .query("seances")
        .withIndex("by_user_patient_date", (q) => q.eq("userId", userId).eq("patientId", patientId))
        .order("asc");
    for await (const seance of seances) {
        if (seanceSplit(seance)?.role === "part") continue;
        // L'index ne trie que par date : on lit tout le dernier jour retenu avant de trier par heure.
        const last = candidates[candidates.length - 1];
        if (candidates.length >= NEW_PATIENT_SEANCE_COUNT && last && seance.date !== last.date) break;
        candidates.push(seance);
    }
    candidates.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return new Set(candidates.slice(0, NEW_PATIENT_SEANCE_COUNT).map((seance) => seance._id));
}

/** Refuse une date hors "YYYY-MM-DD" ou une heure hors "HH:MM" : les requêtes par plage comparent ces chaînes. */
function assertValidSlot(date: string, time: string) {
    if (!isValidDate(date)) throw new ConvexError("Date invalide");
    if (!isValidTime(time)) throw new ConvexError("Heure invalide");
}

function slotLabel(seance: { time: string; duration: number }) {
    const start = timeToMinutes(seance.time);
    return `${minutesToTime(start)}-${minutesToTime(start + seance.duration)}`;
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
    const remainingSeance = await ctx.db
      .query("seances")
      .withIndex("by_patient_by_date", (q) => q.eq("patientId", seance.patientId))
      .first();

    if (remainingSeance === null) {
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
        duration: durationValidator,
        type: seanceTypeValidator
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) {
            throw new Error("Unauthorized!")
        }

        const patient = await ctx.db.get(args.patientId);
        if (!patient || patient.userId !== identity.subject) {
            throw new ConvexError("Patient introuvable");
        }
        assertValidSlot(args.date, args.time);
        const duration = assertValidDuration(args.duration);

        const overlap = await findOverlap(ctx.db, identity.subject, args.date, args.time, duration);
        if (overlap) {
            throw new ConvexError(`Créneau déjà occupé le ${args.date} (${slotLabel(overlap)})`);
        }

        return await ctx.db.insert("seances", {
            patientId: args.patientId,
            date: args.date,
            time: args.time,
            duration,
            type: args.type,
            isBilled: false,
            isPayed: patient.directPayment,
            userId: identity.subject
        });
    }
});

// Update the remove mutation to use the trigger
export const customRemove = customMutation(mutation, customCtx(triggers.wrapDB));
export const remove = customRemove({
    args: {id: v.id("seances")},
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const seance = await getOwned(ctx, "seances", args.id, userId);
        // L'autre moitié d'une séance scindée redevient une séance simple : pas de lien orphelin.
        const twinId = splitTwinId(seanceSplit(seance));
        if (twinId) {
            const twin = await ctx.db.get(twinId);
            if (twin && twin.userId === userId) {
                await ctx.db.patch(twinId, { split: undefined, ...LEGACY_SPLIT_UNSET });
            }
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
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.patientId, userId);

        const startOfMonth = `${args.year}-${String(args.month).padStart(2, "0")}-01`;
        const endOfMonth = endOfMonthString(args.year, args.month);

        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", userId)
                    .eq("patientId", args.patientId)
                    .gte("date", startOfMonth)
                    .lte("date", endOfMonth)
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

/** Marque toutes les séances d'un coup (une seule transaction : tout ou rien). */
export const mark_billed = mutation({
    args: {
        ids: v.array(v.id("seances")),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");

        // Une séance scindée est facturée en une seule ligne (la séance parente) :
        // on marque aussi l'autre moitié, sinon elle reste « non facturée ».
        const toMark = new Set<Id<"seances">>();
        for (const id of args.ids) {
            const seance = await ctx.db.get(id);
            if (!seance || seance.userId !== identity.subject) {
                throw new ConvexError("Séance introuvable");
            }
            toMark.add(id);
            const twinId = splitTwinId(seanceSplit(seance));
            if (twinId) {
                const twin = await ctx.db.get(twinId);
                // Lien orphelin hérité d'avant l'étape 5.5 (ignoré par le backfill) : on ignore une moitié absente.
                if (twin && twin.userId === identity.subject) {
                    toMark.add(twinId);
                }
            }
        }
        for (const id of toMark) {
            await ctx.db.patch(id, { isBilled: true, isPayed: false });
        }
        return { updatedCount: toMark.size };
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

        const seance = await ctx.db.get(args.id);
        if (!seance || seance.userId !== identity.subject) {
            throw new ConvexError("Séance introuvable");
        }
        assertValidSlot(args.date, args.time);

        const overlap = await findOverlap(ctx.db, identity.subject, args.date, args.time, seance.duration, args.id);
        if (overlap) {
            throw new ConvexError(`Créneau déjà occupé le ${args.date} (${slotLabel(overlap)})`);
        }

        await ctx.db.patch(args.id, {
            date: args.date,
            time: args.time,
        });
    }
});

export const get_by_id = query({
    args: {
        id: v.id("seances")
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const seance = await ctx.db.get(args.id);
        return seance && seance.userId === identity.subject ? seance : null;
    }
})

export const get_by_date = query({
    args: {
        date: v.string()
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_date", (q) => q.eq("userId", identity.subject).eq("date", args.date))
            .collect();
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
        const currentDate = new Date().toISOString().slice(0, 10);
        const seance = await ctx.db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", identity.subject)
                    .eq("patientId", args.id)
                    .lte("date", currentDate)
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
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_date", (q) => q.eq("userId", identity.subject).eq("date", args.date))
            .collect();
        const countByType: SeanceCount = seances.reduce((acc, seance) => {
            acc[seance.type] = (acc[seance.type] ?? 0) + 1;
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
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", identity.subject).eq("patientId", args.id)
            )
            .order("desc")
            .collect();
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
        const endOfMonth = endOfMonthString(year, month);
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", identity.subject)
                    .eq("patientId", args.id)
                    .gte("date", startOfMonth)
                    .lte("date", endOfMonth)
            )
            .order("asc")
            .collect();
        // Une séance d'origine du mois est facturée avec sa partie reportée, même si celle-ci
        // tombe un autre mois : on l'ajoute pour que la page de facturation somme les deux durées.
        const inMonth = new Set(seances.map((seance) => seance._id));
        const outOfMonthParts = await Promise.all(seances.map(async (seance) => {
            const split = seanceSplit(seance);
            if (split?.role !== "original" || inMonth.has(split.partId)) return null;
            const part = await ctx.db.get(split.partId);
            return part && part.userId === identity.subject ? part : null;
        }));
        return [...seances, ...outOfMonthParts.filter((part) => part !== null)];
    }
})

export const get_patient_next = query({
    args: {
        id: v.id("patients")
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        const currentDate = new Date().toISOString().slice(0, 10);
        const seance = await ctx.db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", identity.subject)
                    .eq("patientId", args.id)
                    .gt("date", currentDate)
            )
            .order("asc")
            .first();
        return seance?.date;
    },
})

export const split_seance = mutation({
    args: {
        id: v.id("seances"),
        newDuration: durationValidator,
        newDate: v.string(),
        newTime: v.string(),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new Error("Unauthorized!")
        }

        const originalSeance = await ctx.db.get(args.id);
        if (!originalSeance || originalSeance.userId !== identity.subject) {
            throw new ConvexError("Séance introuvable");
        }
        assertValidSlot(args.newDate, args.newTime);
        const splitMinutes = assertValidDuration(args.newDuration);
        const originalMinutes = originalSeance.duration;
        if (splitMinutes >= originalMinutes) {
            throw new ConvexError("La durée à séparer doit être inférieure à la durée de la séance");
        }
        // Un seul lien par séance : scinder une seconde fois écraserait le lien existant.
        if (seanceSplit(originalSeance)) {
            throw new ConvexError("Cette séance est déjà scindée");
        }

        const overlap = await findSplitOverlap(
            ctx.db, identity.subject, originalSeance, args.newDate, args.newTime, splitMinutes,
        );
        if (overlap) {
            throw new ConvexError(`Créneau déjà occupé le ${args.newDate} (${slotLabel(overlap)})`);
        }

        // Create new seance for the remaining duration
        const newSeance = await ctx.db.insert("seances", {
            patientId: originalSeance.patientId,
            date: args.newDate,
            time: args.newTime,
            duration: splitMinutes,
            type: originalSeance.type,
            isBilled: false,
            isPayed: false,
            split: { role: "part", originalId: args.id },
            userId: identity.subject
        });

        // Update original seance's duration and split status
        await ctx.db.patch(args.id, {
            duration: originalMinutes - splitMinutes,
            split: { role: "original", partId: newSeance },
            ...LEGACY_SPLIT_UNSET,
        });

        return { original: args.id, new: newSeance };
    }
});

export const check_time_slot = mutation({
    args: {
        date: v.string(),
        time: v.string(),
        duration: durationValidator,
        /** Séance déplacée : son créneau actuel ne compte pas comme un conflit. */
        excludeId: v.optional(v.id("seances")),
        /** Séance scindée : le créneau vérifié est celui de la partie reportée. */
        splitFromId: v.optional(v.id("seances")),
    },
    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();
        if (!identity) throw new Error("Unauthorized!");
        assertValidSlot(args.date, args.time);
        const duration = assertValidDuration(args.duration);

        const overlap = args.splitFromId
            ? await findSplitOverlap(
                ctx.db,
                identity.subject,
                await getOwned(ctx, "seances", args.splitFromId, identity.subject),
                args.date,
                args.time,
                duration,
            )
            : await findOverlap(ctx.db, identity.subject, args.date, args.time, duration, args.excludeId);
        if (!overlap) {
            return { result: false as const };
        }

        const patient = await ctx.db.get(overlap.patientId);
        const start = timeToMinutes(overlap.time);
        return {
            result: true as const,
            startTime: minutesToTime(start),
            endTime: minutesToTime(start + overlap.duration),
            patientName: `${patient?.firstName} ${patient?.lastName}`,
        };
    }
});

/** Ids des séances du patient facturées au tarif « nouveau patient » (voir lib/pricing.ts). */
export const get_new_patient_seance_ids = query({
  args: { patientId: v.id("patients") },
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "patients", args.patientId, userId);
    return Array.from(await getNewPatientSeanceIds(ctx.db, userId, args.patientId));
  },
});

/**
 * Durée facturée d'une séance : une séance d'origine scindée est facturée sur sa durée
 * initiale (durée restante + partie reportée, même si celle-ci tombe un autre mois),
 * comme sur la page de facturation du patient et dans la facture.
 */
async function billedDuration(db: DatabaseReader, userId: string, seance: Doc<"seances">): Promise<number> {
    const split = seanceSplit(seance);
    if (split?.role !== "original") return seance.duration;
    const part = await db.get(split.partId);
    // Lien orphelin hérité d'avant l'étape 5.5 : seule la durée restante est connue.
    if (!part || part.userId !== userId) return seance.duration;
    return seance.duration + part.duration;
}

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
    const endOfMonth = endOfMonthString(year, month);

    // Les parties reportées sont facturées avec leur séance d'origine : on les écarte.
    const seances = (
      await ctx.db
        .query("seances")
        .withIndex("by_user_date", (q) =>
          q.eq("userId", identity.subject)
            .gte("date", startOfMonth)
            .lte("date", endOfMonth)
        )
        .collect()
    ).filter((seance) => seanceSplit(seance)?.role !== "part");

    // Group seances by patient
    const patientSeances = new Map<Id<"patients">, Doc<"seances">[]>();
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
        const patient = await ctx.db.get(patientId);
        if (!patient) return null;

        const newIds = await getNewPatientSeanceIds(ctx.db, identity.subject, patientId);
        const prices = await Promise.all(sessions.map(async (seance) => {
          const duration = await billedDuration(ctx.db, identity.subject, seance);
          return getSeancePrice(seance.type, duration, newIds.has(seance._id)) ?? 0;
        }));
        const total = prices.reduce((sum, price) => sum + price, 0);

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