import { ConvexError, v } from "convex/values";
import type { DatabaseReader } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { isValidDate, monthRange, isValidTime, minutesToTime, timeToMinutes } from "@/lib/time";
import { getSeancePrice, newPatientSeanceCountOf } from "@/lib/pricing";
import { assertBookable, readTariffs } from "./lib/tariffs";
import { getOwned, requireUserId } from "./lib/auth";
import { seanceTypeValidator } from "./lib/seanceType";
import { assertValidDuration, durationValidator } from "./lib/duration";
import { splitTwinId } from "./lib/split";
import { attendanceValidator, isBillableAttendance, occupiesSlot } from "./lib/attendance";
import { mutationWithTriggers } from "./lib/triggers";
import { paymentsCovering, toCents } from "./lib/payments";
import { slotWarning, slotWarningValidator } from "./lib/unavailability";
import { unavailabilityBetween } from "./unavailability";
import { compareSeanceDateTime } from "@/lib/seance";
import { doc } from "convex-helpers/validators";
import schema from "./schema";

const seanceDoc = doc(schema, "seances");

/**
 * Séance du même praticien qui chevauche [time, time + minutes[ le jour `date`, hors `excludeId`.
 * Une séance annulée libère son créneau (étape F1.2) : elle n'est jamais un conflit.
 */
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
        if (!occupiesSlot(seance.attendance)) return false;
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
 * Ids des séances facturées au tarif « nouveau patient » : les `count` premières séances du
 * patient (date puis heure), hors parties reportées d'une scission et hors séances annulées
 * (étape F1.2). `count` : réglage du praticien (newPatientSeanceCountOf, étape F2.3).
 */
export async function getNewPatientSeanceIds(
    db: DatabaseReader,
    userId: string,
    patientId: Id<"patients">,
    count: number,
): Promise<Set<Id<"seances">>> {
    if (count <= 0) return new Set();
    const candidates: Doc<"seances">[] = [];
    const seances = db
        .query("seances")
        .withIndex("by_user_patient_date", (q) => q.eq("userId", userId).eq("patientId", patientId))
        .order("asc");
    for await (const seance of seances) {
        if (seance.split?.role === "part" || seance.attendance === "cancelled") continue;
        // L'index ne trie que par date : on lit tout le dernier jour retenu avant de trier par heure.
        const last = candidates[candidates.length - 1];
        if (candidates.length >= count && last && seance.date !== last.date) break;
        candidates.push(seance);
    }
    candidates.sort(compareSeanceDateTime);
    return new Set(candidates.slice(0, count).map((seance) => seance._id));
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

export const create = mutationWithTriggers({
    args: {
        patientId: v.id("patients"),
        date: v.string(),
        time: v.string(),
        duration: durationValidator,
        type: seanceTypeValidator
    },
    returns: v.id("seances"),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const patient = await getOwned(ctx, "patients", args.patientId, userId);
        assertValidSlot(args.date, args.time);
        const duration = assertValidDuration(args.duration);
        // Étape F2.4 : le type est libre, mais doit être celui d'un tarif actif du compte.
        assertBookable(await readTariffs(ctx.db, userId), args.type, duration);

        const overlap = await findOverlap(ctx.db, userId, args.date, args.time, duration);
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
            userId
        });
    }
});

export const remove = mutationWithTriggers({
    args: {id: v.id("seances")},
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const seance = await getOwned(ctx, "seances", args.id, userId);
        // L'autre moitié d'une séance scindée redevient une séance simple : pas de lien orphelin.
        const twinId = splitTwinId(seance.split);
        if (twinId) {
            const twin = await ctx.db.get(twinId);
            if (twin && twin.userId === userId) {
                await ctx.db.patch(twinId, { split: undefined });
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
    returns: v.object({ updatedCount: v.number() }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.patientId, userId);

        const { start: startOfMonth, end: endOfMonth } = monthRange(args.year, args.month);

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

        return { updatedCount: seances.length };
    }
})

/** Marque toutes les séances d'un coup (une seule transaction : tout ou rien). */
export const mark_billed = mutation({
    args: {
        ids: v.array(v.id("seances")),
    },
    returns: v.object({ updatedCount: v.number() }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);

        // Une séance scindée est facturée en une seule ligne (la séance parente) :
        // on marque aussi l'autre moitié, sinon elle reste « non facturée ».
        const toMark = new Set<Id<"seances">>();
        for (const id of args.ids) {
            const seance = await getOwned(ctx, "seances", id, userId);
            toMark.add(id);
            const twinId = splitTwinId(seance.split);
            if (twinId) {
                const twin = await ctx.db.get(twinId);
                // Défensif : `remove` défait le lien, mais une moitié absente ne doit pas bloquer la facturation.
                if (twin && twin.userId === userId) {
                    toMark.add(twinId);
                }
            }
        }
        for (const id of toMark) {
            // `isPayed` n'est pas touché : il suit les règlements (convex/payments.ts, étape F3.1).
            // Renvoyer la facture de séances déjà réglées ne doit pas les repasser « non payées ».
            await ctx.db.patch(id, { isBilled: true });
        }
        return { updatedCount: toMark.size };
    }
});

/**
 * Statut de présence d'une séance (étape F1.1) ; `attendance` absent l'efface.
 * Une séance scindée reçoit le même statut sur ses deux moitiés : une annulation ou une
 * absence porte sur la séance entière.
 * Une séance annulée libère son créneau (étape F1.2) : la rétablir (ou la passer en absence)
 * le reprend, ce qui est refusé si une autre séance l'occupe entre-temps.
 */
export const set_attendance = mutation({
    args: {
        id: v.id("seances"),
        attendance: v.optional(attendanceValidator),
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const seance = await getOwned(ctx, "seances", args.id, userId);
        const twinId = splitTwinId(seance.split);
        const twin = twinId ? await ctx.db.get(twinId) : null;
        // Défensif, comme dans mark_billed : une moitié absente ne bloque pas la mise à jour.
        const halves = twin && twin.userId === userId ? [seance, twin] : [seance];

        if (!occupiesSlot(seance.attendance) && occupiesSlot(args.attendance)) {
            for (const half of halves) {
                // L'autre moitié est encore annulée : findOverlap l'ignore.
                const overlap = await findOverlap(ctx.db, userId, half.date, half.time, half.duration, half._id);
                if (overlap) {
                    throw new ConvexError(`Créneau déjà occupé le ${half.date} (${slotLabel(overlap)})`);
                }
            }
        }

        for (const half of halves) {
            await ctx.db.patch(half._id, { attendance: args.attendance });
        }
        return null;
    }
});

export const update_date = mutation({
    args: {
        id: v.id("seances"),
        date: v.string(),
        time: v.string(),
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const seance = await getOwned(ctx, "seances", args.id, userId);
        assertValidSlot(args.date, args.time);

        const overlap = await findOverlap(ctx.db, userId, args.date, args.time, seance.duration, args.id);
        if (overlap) {
            throw new ConvexError(`Créneau déjà occupé le ${args.date} (${slotLabel(overlap)})`);
        }

        // Étape F4.1 : une séance déplacée reçoit un nouveau rappel pour son nouveau créneau.
        const moved = seance.date !== args.date || seance.time !== args.time;
        await ctx.db.patch(args.id, {
            date: args.date,
            time: args.time,
            ...(moved ? { reminderSentAt: undefined } : {}),
        });
    }
});

export const monthly_seance_by_patient_id = query({
    args: {
        id: v.id("patients"),
        month: v.number(),
        year: v.number(),
    },
    returns: v.array(seanceDoc),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const { start: startOfMonth, end: endOfMonth } = monthRange(args.year, args.month);
        const seances = await ctx.db
            .query("seances")
            .withIndex("by_user_patient_date", (q) =>
                q.eq("userId", userId)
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
            const split = seance.split;
            if (split?.role !== "original" || inMonth.has(split.partId)) return null;
            const part = await ctx.db.get(split.partId);
            return part && part.userId === userId ? part : null;
        }));
        // L'index ne trie que par date : on trie par heure pour que les séances d'un même jour
        // ne restent pas dans l'ordre de création.
        return [...seances, ...outOfMonthParts.filter((part) => part !== null)].sort(compareSeanceDateTime);
    }
})

/** Nombre de séances passées et à venir affichées sur la fiche patient. */
const PATIENT_SEANCES_LIMIT = 10;

/**
 * Lit au plus `limit` séances dans l'ordre de l'index (par date), en terminant le dernier jour
 * lu : l'index ne trie pas par heure, le tri final par heure doit voir tout ce jour-là.
 */
async function takeWholeDays(seances: AsyncIterable<Doc<"seances">>, limit: number) {
    const taken: Doc<"seances">[] = [];
    for await (const seance of seances) {
        const last = taken[taken.length - 1];
        if (taken.length >= limit && last && seance.date !== last.date) break;
        taken.push(seance);
    }
    return taken;
}

/**
 * Séances d'un patient pour sa fiche : les prochaines (à partir de `today`, inclus) dans l'ordre
 * chronologique, et les passées de la plus récente à la plus ancienne. `today` vient du client,
 * pour que la limite suive son fuseau horaire.
 */
export const list_by_patient = query({
    args: {
        patientId: v.id("patients"),
        today: v.string(),
    },
    returns: v.object({
        upcoming: v.array(seanceDoc),
        past: v.array(seanceDoc),
    }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.patientId, userId);
        if (!isValidDate(args.today)) throw new ConvexError("Date invalide");

        const [upcoming, past] = await Promise.all([
            takeWholeDays(
                ctx.db
                    .query("seances")
                    .withIndex("by_user_patient_date", (q) =>
                        q.eq("userId", userId).eq("patientId", args.patientId).gte("date", args.today))
                    .order("asc"),
                PATIENT_SEANCES_LIMIT,
            ),
            takeWholeDays(
                ctx.db
                    .query("seances")
                    .withIndex("by_user_patient_date", (q) =>
                        q.eq("userId", userId).eq("patientId", args.patientId).lt("date", args.today))
                    .order("desc"),
                PATIENT_SEANCES_LIMIT,
            ),
        ]);

        upcoming.sort(compareSeanceDateTime);
        past.sort((a, b) => compareSeanceDateTime(b, a));
        return {
            upcoming: upcoming.slice(0, PATIENT_SEANCES_LIMIT),
            past: past.slice(0, PATIENT_SEANCES_LIMIT),
        };
    }
})

export const split_seance = mutation({
    args: {
        id: v.id("seances"),
        newDuration: durationValidator,
        newDate: v.string(),
        newTime: v.string(),
    },
    returns: v.object({ original: v.id("seances"), new: v.id("seances") }),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const originalSeance = await getOwned(ctx, "seances", args.id, userId);
        assertValidSlot(args.newDate, args.newTime);
        const splitMinutes = assertValidDuration(args.newDuration);
        const originalMinutes = originalSeance.duration;
        if (splitMinutes >= originalMinutes) {
            throw new ConvexError("La durée à séparer doit être inférieure à la durée de la séance");
        }
        // Un seul lien par séance : scinder une seconde fois écraserait le lien existant.
        if (originalSeance.split) {
            throw new ConvexError("Cette séance est déjà scindée");
        }

        const overlap = await findSplitOverlap(
            ctx.db, userId, originalSeance, args.newDate, args.newTime, splitMinutes,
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
            // Les deux moitiés partagent le statut de présence (voir set_attendance).
            attendance: originalSeance.attendance,
            userId
        });

        // Update original seance's duration and split status
        await ctx.db.patch(args.id, {
            duration: originalMinutes - splitMinutes,
            split: { role: "original", partId: newSeance },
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
    // `warning` (étape F4.2) : jour de fermeture ou créneau hors des horaires d'ouverture.
    // Jamais bloquant : la séance peut être posée, la modale l'affiche.
    returns: v.union(
        v.object({ result: v.literal(false), warning: v.optional(slotWarningValidator) }),
        v.object({
            result: v.literal(true),
            startTime: v.string(),
            endTime: v.string(),
            patientName: v.string(),
            warning: v.optional(slotWarningValidator),
        }),
    ),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        assertValidSlot(args.date, args.time);
        const duration = assertValidDuration(args.duration);

        const practitioner = await ctx.db
            .query("practitioners")
            .withIndex("by_user", (q) => q.eq("userId", userId))
            .unique();
        const warning = slotWarning(
            await unavailabilityBetween(ctx.db, userId, args.date, args.date),
            practitioner?.workingHours,
            args.date,
            args.time,
            duration,
        ) ?? undefined;

        const overlap = args.splitFromId
            ? await findSplitOverlap(
                ctx.db,
                userId,
                await getOwned(ctx, "seances", args.splitFromId, userId),
                args.date,
                args.time,
                duration,
            )
            : await findOverlap(ctx.db, userId, args.date, args.time, duration, args.excludeId);
        if (!overlap) {
            return { result: false as const, warning };
        }

        const patient = await ctx.db.get(overlap.patientId);
        const start = timeToMinutes(overlap.time);
        return {
            result: true as const,
            startTime: minutesToTime(start),
            endTime: minutesToTime(start + overlap.duration),
            patientName: patient ? `${patient.firstName} ${patient.lastName}` : "patient inconnu",
            warning,
        };
    }
});

/** Ids des séances du patient facturées au tarif « nouveau patient » (voir lib/pricing.ts). */
export const get_new_patient_seance_ids = query({
  args: { patientId: v.id("patients") },
  returns: v.array(v.id("seances")),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    await getOwned(ctx, "patients", args.patientId, userId);
    const practitioner = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    const count = newPatientSeanceCountOf(practitioner);
    return Array.from(await getNewPatientSeanceIds(ctx.db, userId, args.patientId, count));
  },
});

/**
 * Durée facturée d'une séance : une séance d'origine scindée est facturée sur sa durée
 * initiale (durée restante + partie reportée, même si celle-ci tombe un autre mois),
 * comme sur la page de facturation du patient et dans la facture.
 */
export async function billedDuration(db: DatabaseReader, userId: string, seance: Doc<"seances">): Promise<number> {
    const split = seance.split;
    if (split?.role !== "original") return seance.duration;
    const part = await db.get(split.partId);
    // Défensif (lien orphelin) : seule la durée restante est connue.
    if (!part || part.userId !== userId) return seance.duration;
    return seance.duration + part.duration;
}

export const get_monthly_billing = query({
  args: {
    month: v.optional(v.number()),
    year: v.optional(v.number()),
    /**
     * Jour local du client ("YYYY-MM-DD") : borne des séances en paiement direct comptées
     * comme encaissées. Fourni par le client car Convex tourne en UTC.
     */
    today: v.string(),
  },
  returns: v.array(
    v.object({
      patientId: v.id("patients"),
      patientName: v.string(),
      directPayment: v.boolean(),
      seances: v.array(seanceDoc),
      /** Montant des séances tarifées ; une séance sans tarif compte 0 (voir missingTariffCount). */
      total: v.number(),
      /** Montant des séances passées ou du jour (date <= today). */
      elapsedTotal: v.number(),
      /** Séances sans tarif dans la table `tariffs` (étape F2.2) : affichées « Tarif manquant ». */
      missingTariffCount: v.number(),
      sessionCount: v.number(),
      billableCount: v.number(),
      paidCount: v.number(),
      /**
       * Total des règlements (étape F3.1, convex/payments.ts) qui couvrent les séances du mois, en
       * euros : non nul avec des séances encore non payées, le mois est « partiellement payé ».
       */
      paidAmount: v.number(),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    if (!isValidDate(args.today)) throw new ConvexError("Date invalide");
    // Mois par défaut tiré du jour local du client, pas de l'horloge UTC du serveur.
    const [todayYear, todayMonth] = args.today.split("-").map(Number);
    const year = args.year ?? todayYear!;
    const month = args.month ?? todayMonth!;

    const { start: startOfMonth, end: endOfMonth } = monthRange(year, month);

    // Étape F1.2 : une séance annulée n'est jamais facturée, une absence non excusée seulement
    // si le praticien l'a choisi (paramètre absent : non facturée).
    const practitioner = await ctx.db
      .query("practitioners")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    const billMissedSeances = practitioner?.billMissedSeances === true;
    // Étape F2.3 : nombre de séances au tarif « nouveau patient » réglé par le praticien.
    const newPatientSeanceCount = newPatientSeanceCountOf(practitioner);
    // Étape F2.2 : les prix viennent des tarifs du compte, lus une fois pour tout le mois.
    const tariffs = await readTariffs(ctx.db, userId);

    // Les parties reportées sont facturées avec leur séance d'origine : on les écarte.
    const seances = (
      await ctx.db
        .query("seances")
        .withIndex("by_user_date", (q) =>
          q.eq("userId", userId)
            .gte("date", startOfMonth)
            .lte("date", endOfMonth)
        )
        .collect()
    ).filter((seance) =>
      seance.split?.role !== "part" && isBillableAttendance(seance.attendance, billMissedSeances));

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

        const newIds = await getNewPatientSeanceIds(ctx.db, userId, patientId, newPatientSeanceCount);
        const prices = await Promise.all(sessions.map(async (seance) => {
          const duration = await billedDuration(ctx.db, userId, seance);
          return getSeancePrice(tariffs, seance.type, duration, newIds.has(seance._id));
        }));
        const total = prices.reduce<number>((sum, price) => sum + (price ?? 0), 0);
        const elapsedTotal = prices.reduce<number>(
          (sum, price, i) => (sessions[i]!.date <= args.today ? sum + (price ?? 0) : sum),
          0,
        );
        const missingTariffCount = prices.filter((price) => price === null).length;
        const payments = await paymentsCovering(ctx.db, userId, patientId, new Set(sessions.map((s) => s._id)));
        const paidAmount = payments.reduce((sum, payment) => sum + toCents(payment.amount), 0) / 100;

        return {
          patientId,
          patientName: `${patient.firstName} ${patient.lastName}`,
          directPayment: patient.directPayment,
          seances: sessions,
          total,
          elapsedTotal,
          missingTariffCount,
          sessionCount: sessions.length,
          billableCount: sessions.filter(s => !s.isBilled).length,
          paidCount: sessions.filter(s => s.isPayed).length,
          paidAmount,
        };
      })
    );

    return results.filter((r): r is NonNullable<typeof r> => r !== null);
  },
});