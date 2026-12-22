import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import { patientStatusValidator } from "./lib/patientStatus";
import { seanceTypeValidator } from "./lib/seanceType";
import { durationValidator } from "./lib/duration";
import { splitValidator } from "./lib/split";
import { attendanceValidator } from "./lib/attendance";
import { timeZoneValidator } from "./lib/timeZone";
import { tariffFields } from "./lib/tariffs";
import { paymentMethodValidator } from "./lib/paymentMethod";
import { unavailabilityFields, workingHoursValidator } from "./lib/unavailability";
import { waitlistValidator } from "./lib/waitlist";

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
        // Absent : séance non scindée (étape 5.5, voir convex/lib/split.ts).
        split: v.optional(splitValidator),
        // Absent : séance prévue ou effectuée (étape F1.1, voir convex/lib/attendance.ts).
        // Facultatif : aucun document existant n'a besoin de migration.
        attendance: v.optional(attendanceValidator),
        // Étape F4.1 : envoi du rappel par e-mail (ms), pour ne pas l'envoyer deux fois. Effacé quand
        // la séance est déplacée (seance.update_date) ou que l'envoi échoue de façon transitoire
        // (reminders.release). Facultatif : aucune migration.
        reminderSentAt: v.optional(v.number()),
    })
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
        // Étape F1.3 : dossier patient. Facultatifs, donc aucun document existant n'a besoin de
        // migration ; un champ vidé est retiré du document. `referrer` (médecin prescripteur) et
        // `reason` (motif de consultation) sont des données de santé : jamais dans un log ni un e-mail.
        phone: v.optional(v.string()),
        address: v.optional(v.string()),
        guardian: v.optional(v.object({
            name: v.string(),
            relation: v.string(),
            email: v.optional(v.string()),
            phone: v.optional(v.string()),
        })),
        referrer: v.optional(v.string()),
        reason: v.optional(v.string()),
        // Étape F4.1 : `false` = le patient ne reçoit pas les rappels de séance. Absent : il les
        // reçoit si le praticien les a activés. Facultatif : aucune migration.
        reminders: v.optional(v.boolean()),
        // Étape F4.3 : inscription sur la liste d'attente (convex/lib/waitlist.ts). Absent : pas en
        // attente. N'est affichée que pour un patient `pending`. Facultatif : aucune migration.
        waitlist: v.optional(waitlistValidator),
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
    // Profil du praticien (étape 12.1) : un document par compte Clerk (garanti par
    // practitioners.upsert et migratePractitioner, pas par l'index), identité destinée aux
    // factures et aux e-mails (lue à partir de l'étape 12.3).
    practitioners: defineTable({
      userId: v.string(),
      name: v.string(),
      profession: v.string(),
      contactEmail: v.string(),
      // Étape 16.1 : identifiants imprimés sur les factures. Facultatifs, donc aucun document
      // existant n'a besoin de migration ; un champ vidé est retiré du document.
      siret: v.optional(v.string()),
      adeliOrRpps: v.optional(v.string()),
      address: v.optional(v.string()),
      // Étape F1.2 : facturer les absences non excusées. Absent : non (aucune migration).
      billMissedSeances: v.optional(v.boolean()),
      // Étape F2.1 : nombre de premières séances facturées au tarif « nouveau patient ».
      // Absent : NEW_PATIENT_SEANCE_COUNT (lib/pricing.ts). Facultatif : aucune migration.
      newPatientSeanceCount: v.optional(v.number()),
      // Étape F4.1 : rappels de séance par e-mail (convex/reminders.ts). Absent : désactivés.
      // Facultatif : aucune migration.
      seanceReminders: v.optional(v.boolean()),
      // Fuseau horaire du cabinet (convex/lib/timeZone.ts), dans lequel les séances sont saisies :
      // le cron des rappels en dépend. Absent : Europe/Paris. Facultatif : aucune migration.
      timeZone: v.optional(timeZoneValidator),
      // Étape F4.2 : horaires d'ouverture, une plage par jour de la semaine (convex/lib/unavailability.ts).
      // Absent : aucune restriction. Facultatif : aucune migration.
      workingHours: v.optional(workingHoursValidator),
    })
    .index("by_user", ["userId"])
    // Comptes qui ont activé les rappels : seuls ceux-là sont lus par le cron (étape F4.1).
    .index("by_seance_reminders", ["seanceReminders"]),
    // Factures émises (étape 16.2) : une par patient et par mois, numérotées `YYYY-NNNN` par
    // compte et par année (voir convex/invoices.ts). Nouvelle table : aucune migration.
    // Un patient supprimé garde ses factures, pour qu'un numéro émis ne soit jamais réutilisé.
    invoices: defineTable({
      userId: v.string(),
      patientId: v.id("patients"),
      year: v.number(),
      month: v.number(),
      sequence: v.number(),
      number: v.string(),
      issuedAt: v.number(),
      // Dernière relance d'impayé envoyée (étape F3.2, app/api/send en mode `reminder`), en ms.
      // Champ facultatif : aucune migration.
      lastReminderAt: v.optional(v.number()),
    })
    .index("by_user_patient_month", ["userId", "patientId", "year", "month"])
    .index("by_user_year_sequence", ["userId", "year", "sequence"]),
    // Tarifs par compte (étape F2.1, voir convex/lib/tariffs.ts). Nouvelle table : remplie pour
    // les comptes existants par convex/migrateTariffs.ts (backfillTariffs).
    tariffs: defineTable(tariffFields)
    .index("by_user", ["userId"]),
    // Règlements reçus (étape F3.1, voir convex/payments.ts). Nouvelle table : aucune migration.
    // `seances.isPayed` reste la source de l'état « payé » : une séance payée avant cette étape
    // n'a pas de règlement et garde sa valeur. `amount` en euros, `date` "YYYY-MM-DD".
    payments: defineTable({
      userId: v.string(),
      patientId: v.id("patients"),
      invoiceId: v.optional(v.id("invoices")),
      seanceIds: v.array(v.id("seances")),
      amount: v.number(),
      method: paymentMethodValidator,
      date: v.string(),
    })
    .index("by_user_date", ["userId", "date"])
    .index("by_user_patient", ["userId", "patientId"]),
    // Fermetures du cabinet (étape F4.2, voir convex/unavailability.ts) : jours entiers, de `from`
    // à `to` inclus. Ombrées dans l'agenda, avertissement (jamais bloquant) à la prise de séance.
    // Nouvelle table : aucune migration.
    unavailability: defineTable(unavailabilityFields)
    .index("by_user_to", ["userId", "to"]),
});

