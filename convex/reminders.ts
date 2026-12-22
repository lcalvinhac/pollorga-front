import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { invoiceRecipient } from "./lib/invoiceRecipient";
import { isInWindow, reminderEmail, reminderWindow, type LocalSlot } from "./lib/seanceReminder";
import { DEFAULT_TIME_ZONE } from "./lib/timeZone";
import { billingSender } from "@/lib/practitioner";

/**
 * Rappels de séance par e-mail (étape F4.1 de docs/feature-proposals.md), lancés chaque heure
 * par convex/crons.ts. Fonctions internes uniquement : ni le client ni une route app/api ne
 * peuvent les appeler, et elles n'ont pas d'identité utilisateur. Chaque séance est lue avec le
 * `userId` du praticien qui a activé les rappels (`practitioners.seanceReminders`), et son patient
 * doit appartenir au même compte et ne pas s'être désinscrit (`patients.reminders === false`).
 *
 * Envoi par l'API Resend avec la variable d'environnement Convex `RESEND_API_KEY`.
 * Logs : des nombres et des types d'erreur uniquement, jamais d'adresse, de nom ni de contenu d'e-mail.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
/** Plafond d'envois par passage : le reste part aux passages suivants tant que la séance reste dans la fenêtre. */
const MAX_SENDS_PER_RUN = 200;

const dueReminderValidator = v.object({
    seanceId: v.id("seances"),
    date: v.string(),
    time: v.string(),
    to: v.string(),
    practitionerName: v.string(),
    practitionerAddress: v.optional(v.string()),
    contactEmail: v.string(),
});

/** Le rappel de cette séance doit-il partir (hors fenêtre horaire) ? */
function isRemindable(seance: Doc<"seances">, patient: Doc<"patients"> | null, userId: string): patient is Doc<"patients"> {
    return (
        seance.userId === userId &&
        seance.attendance !== "cancelled" &&
        seance.reminderSentAt === undefined &&
        patient !== null &&
        patient.userId === userId &&
        patient.reminders !== false
    );
}

/** Séances à rappeler à l'instant `nowMs`, pour les seuls comptes qui ont activé les rappels. */
export const due = internalQuery({
    args: { nowMs: v.number() },
    returns: v.object({ reminders: v.array(dueReminderValidator), noRecipient: v.number() }),
    handler: async (ctx, args) => {
        const practitioners = await ctx.db
            .query("practitioners")
            .withIndex("by_seance_reminders", (q) => q.eq("seanceReminders", true))
            .collect();

        const due = [];
        let noRecipient = 0;
        for (const practitioner of practitioners) {
            const { userId } = practitioner;
            // Heure locale du cabinet : les séances y sont saisies (ex. La Réunion, UTC+4).
            const window = reminderWindow(args.nowMs, practitioner.timeZone ?? DEFAULT_TIME_ZONE);
            const seances = await ctx.db
                .query("seances")
                .withIndex("by_user_date", (q) =>
                    q.eq("userId", userId).gte("date", window.from.date).lte("date", window.to.date))
                .collect();
            for (const seance of seances) {
                if (!isInWindow(seance, window)) continue;
                const patient = await ctx.db.get(seance.patientId);
                if (!isRemindable(seance, patient, userId)) continue;
                // Même destinataire que les factures (F1.4) : le responsable légal s'il a un e-mail.
                const recipient = invoiceRecipient(patient);
                if (!recipient) {
                    noRecipient++;
                    continue;
                }
                due.push({
                    seanceId: seance._id,
                    date: seance.date,
                    time: seance.time,
                    to: recipient.email,
                    practitionerName: practitioner.name,
                    practitionerAddress: practitioner.address,
                    contactEmail: practitioner.contactEmail,
                });
            }
        }
        return { reminders: due, noRecipient };
    },
});

/**
 * Réserve l'envoi du rappel : relit la séance (et les réglages) au moment d'envoyer et pose
 * `reminderSentAt`. `false` si elle a été annulée, déplacée, déjà rappelée, ou si le praticien
 * ou le patient a désactivé les rappels entre-temps : rien ne doit partir.
 */
export const claim = internalMutation({
    args: { seanceId: v.id("seances"), date: v.string(), time: v.string(), nowMs: v.number() },
    returns: v.boolean(),
    handler: async (ctx, args) => {
        const seance = await ctx.db.get(args.seanceId);
        if (!seance || seance.date !== args.date || seance.time !== args.time) return false;
        const practitioner = await ctx.db
            .query("practitioners")
            .withIndex("by_user", (q) => q.eq("userId", seance.userId))
            .unique();
        if (practitioner?.seanceReminders !== true) return false;
        const patient = await ctx.db.get(seance.patientId);
        if (!isRemindable(seance, patient, seance.userId)) return false;
        await ctx.db.patch(seance._id, { reminderSentAt: args.nowMs });
        return true;
    },
});

/** Envoi échoué : retire la réservation pour que le passage suivant réessaie. */
export const release = internalMutation({
    args: { seanceId: v.id("seances"), nowMs: v.number() },
    returns: v.null(),
    handler: async (ctx, args) => {
        const seance = await ctx.db.get(args.seanceId);
        // Ne retire que la réservation de ce passage.
        if (seance && seance.reminderSentAt === args.nowMs) {
            await ctx.db.patch(seance._id, { reminderSentAt: undefined });
        }
        return null;
    },
});

/** Envoie un rappel par l'API Resend. `true` si Resend l'a accepté. */
async function sendWithResend(apiKey: string, reminder: LocalSlot & {
    seanceId: string;
    to: string;
    practitionerName: string;
    practitionerAddress?: string;
    contactEmail: string;
}): Promise<{ ok: true } | { ok: false; reason: string; retryable: boolean }> {
    const { subject, html, text } = reminderEmail(reminder);
    try {
        const response = await fetch(RESEND_ENDPOINT, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                // Une séance déplacée change de clé ; un nouvel essai du même rappel n'est pas renvoyé.
                "Idempotency-Key": `seance-reminder/${reminder.seanceId}/${reminder.date}T${reminder.time}`,
            },
            body: JSON.stringify({
                from: billingSender(reminder.practitionerName),
                to: [reminder.to],
                reply_to: reminder.contactEmail,
                subject,
                html,
                text,
            }),
        });
        if (response.ok) return { ok: true };
        // 4xx (hors 408 et 429) : requête refusée (adresse invalide, domaine non vérifié, clé
        // d'idempotence réutilisée...). Un nouvel essai échouerait pareil chaque heure.
        const retryable = response.status >= 500 || response.status === 408 || response.status === 429;
        return { ok: false, reason: `http_${response.status}`, retryable };
    } catch (error) {
        return { ok: false, reason: `network_${error instanceof Error ? error.name : "unknown"}`, retryable: true };
    }
}

/** Passage horaire du cron : envoie les rappels dus. */
export const sendDue = internalAction({
    args: {},
    returns: v.null(),
    handler: async (ctx) => {
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            // Lever plutôt que retourner : le passage apparaît en échec dans le tableau de bord Convex.
            throw new Error("Rappels de séance : RESEND_API_KEY absente des variables d'environnement Convex");
        }
        const nowMs = Date.now();
        const { reminders: due, noRecipient } = await ctx.runQuery(internal.reminders.due, { nowMs });

        let sent = 0;
        let skipped = 0;
        const failures: Record<string, number> = {};
        const countFailure = (reason: string) => {
            failures[reason] = (failures[reason] ?? 0) + 1;
        };
        for (const reminder of due.slice(0, MAX_SENDS_PER_RUN)) {
            // Une erreur sur un rappel (conflit, erreur transitoire) n'arrête pas les suivants.
            try {
                const claimed = await ctx.runMutation(internal.reminders.claim, {
                    seanceId: reminder.seanceId,
                    date: reminder.date,
                    time: reminder.time,
                    nowMs,
                });
                if (!claimed) {
                    skipped++;
                    continue;
                }
                const result = await sendWithResend(apiKey, reminder);
                if (result.ok) {
                    sent++;
                } else if (result.retryable) {
                    countFailure(result.reason);
                    await ctx.runMutation(internal.reminders.release, { seanceId: reminder.seanceId, nowMs });
                } else {
                    // Échec définitif : la réservation reste posée, pas de nouvel essai.
                    countFailure(`${result.reason}_permanent`);
                }
            } catch (error) {
                countFailure(`error_${error instanceof Error ? error.name : "unknown"}`);
            }
        }

        const failed = Object.values(failures).reduce((total, count) => total + count, 0);
        const deferred = Math.max(0, due.length - MAX_SENDS_PER_RUN);
        if (due.length > 0 || noRecipient > 0) {
            // Des nombres et des types d'erreur uniquement.
            console.log("Rappels de séance", { due: due.length, sent, skipped, failed, deferred, noRecipient, failures });
        }
        return null;
    },
});
