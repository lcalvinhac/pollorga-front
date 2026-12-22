import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { getOwned, requireUserId } from "./lib/auth";
import {
    desiredSlotValidator,
    matchesDesiredSlots,
    normalizeWaitlistInput,
    waitlistError,
    waitlistInputValidator,
    type Waitlist,
} from "./lib/waitlist";

/**
 * Liste d'attente (étape F4.3, règles dans convex/lib/waitlist.ts). L'entrée est portée par le
 * patient (`patients.waitlist`) ; seuls les patients `pending` sont affichés comme en attente.
 */

const waitingPatientValidator = v.object({
    _id: v.id("patients"),
    firstName: v.string(),
    lastName: v.string(),
    since: v.number(),
    desiredSlots: v.array(desiredSlotValidator),
    note: v.optional(v.string()),
});

type WaitingPatient = Doc<"patients"> & { waitlist: Waitlist };

/** Le patient est-il en attente : inscrit et sans séance (statut `pending`) ? */
const isWaiting = (patient: Doc<"patients">): patient is WaitingPatient =>
    patient.status === "pending" && patient.waitlist !== undefined;

const toWaitingPatient = (patient: WaitingPatient) => ({
    _id: patient._id,
    firstName: patient.firstName,
    lastName: patient.lastName,
    since: patient.waitlist.since,
    desiredSlots: patient.waitlist.desiredSlots,
    note: patient.waitlist.note,
});

async function waitingPatients(ctx: QueryCtx, userId: string): Promise<WaitingPatient[]> {
    const patients = await ctx.db
        .query("patients")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .collect();
    return patients.filter(isWaiting).sort((a, b) => a.waitlist.since - b.waitlist.since);
}

/** Patients en attente, du plus ancien au plus récent. */
export const list = query({
    args: {},
    returns: v.array(waitingPatientValidator),
    handler: async (ctx) => {
        const userId = await requireUserId(ctx);
        return (await waitingPatients(ctx, userId)).map(toWaitingPatient);
    },
});

/**
 * Patients en attente dont un créneau souhaité contient la séance `seanceId` (proposés quand
 * elle est annulée), du plus ancien au plus récent. Le patient de la séance est exclu.
 */
export const matches = query({
    args: { seanceId: v.id("seances") },
    returns: v.array(waitingPatientValidator),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const seance = await getOwned(ctx, "seances", args.seanceId, userId);
        return (await waitingPatients(ctx, userId))
            .filter((patient) => patient._id !== seance.patientId)
            .filter((patient) => matchesDesiredSlots(patient.waitlist.desiredSlots, seance.date, seance.time, seance.duration))
            .map(toWaitingPatient);
    },
});

/**
 * Inscrit le patient sur la liste d'attente, ou modifie ses créneaux souhaités. La date
 * d'inscription (`since`) est gardée lors d'une modification : le patient garde sa place.
 */
export const set = mutation({
    args: { patientId: v.id("patients"), waitlist: waitlistInputValidator },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        const patient = await getOwned(ctx, "patients", args.patientId, userId);
        const error = waitlistError(args.waitlist);
        if (error) {
            throw new ConvexError(error);
        }
        const { desiredSlots, note } = normalizeWaitlistInput(args.waitlist);
        await ctx.db.patch(args.patientId, {
            waitlist: { since: patient.waitlist?.since ?? Date.now(), desiredSlots, note },
        });
        return null;
    },
});

/** Retire le patient de la liste d'attente. */
export const remove = mutation({
    args: { patientId: v.id("patients") },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await requireUserId(ctx);
        await getOwned(ctx, "patients", args.patientId, userId);
        await ctx.db.patch(args.patientId, { waitlist: undefined });
        return null;
    },
});
