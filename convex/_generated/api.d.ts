/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as agenda from "../agenda.js";
import type * as crons from "../crons.js";
import type * as invoices from "../invoices.js";
import type * as lib_attendance from "../lib/attendance.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_duration from "../lib/duration.js";
import type * as lib_invoiceRecipient from "../lib/invoiceRecipient.js";
import type * as lib_patientStatus from "../lib/patientStatus.js";
import type * as lib_patientValidation from "../lib/patientValidation.js";
import type * as lib_paymentMethod from "../lib/paymentMethod.js";
import type * as lib_payments from "../lib/payments.js";
import type * as lib_practitionerValidation from "../lib/practitionerValidation.js";
import type * as lib_seanceNote from "../lib/seanceNote.js";
import type * as lib_seanceReminder from "../lib/seanceReminder.js";
import type * as lib_seanceType from "../lib/seanceType.js";
import type * as lib_search from "../lib/search.js";
import type * as lib_split from "../lib/split.js";
import type * as lib_tariffs from "../lib/tariffs.js";
import type * as lib_timeZone from "../lib/timeZone.js";
import type * as lib_triggers from "../lib/triggers.js";
import type * as lib_unavailability from "../lib/unavailability.js";
import type * as lib_waitlist from "../lib/waitlist.js";
import type * as migrateOrphanNotes from "../migrateOrphanNotes.js";
import type * as migratePatientStatus from "../migratePatientStatus.js";
import type * as migratePractitioner from "../migratePractitioner.js";
import type * as migrateSeanceDuration from "../migrateSeanceDuration.js";
import type * as migrateSeanceSplit from "../migrateSeanceSplit.js";
import type * as migrateSeanceType from "../migrateSeanceType.js";
import type * as migrateTariffs from "../migrateTariffs.js";
import type * as migrateUserId from "../migrateUserId.js";
import type * as notes from "../notes.js";
import type * as patientList from "../patientList.js";
import type * as patients from "../patients.js";
import type * as payments from "../payments.js";
import type * as practitioners from "../practitioners.js";
import type * as reminders from "../reminders.js";
import type * as reports from "../reports.js";
import type * as seance from "../seance.js";
import type * as tariffs from "../tariffs.js";
import type * as unavailability from "../unavailability.js";
import type * as waitlist from "../waitlist.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  agenda: typeof agenda;
  crons: typeof crons;
  invoices: typeof invoices;
  "lib/attendance": typeof lib_attendance;
  "lib/auth": typeof lib_auth;
  "lib/duration": typeof lib_duration;
  "lib/invoiceRecipient": typeof lib_invoiceRecipient;
  "lib/patientStatus": typeof lib_patientStatus;
  "lib/patientValidation": typeof lib_patientValidation;
  "lib/paymentMethod": typeof lib_paymentMethod;
  "lib/payments": typeof lib_payments;
  "lib/practitionerValidation": typeof lib_practitionerValidation;
  "lib/seanceNote": typeof lib_seanceNote;
  "lib/seanceReminder": typeof lib_seanceReminder;
  "lib/seanceType": typeof lib_seanceType;
  "lib/search": typeof lib_search;
  "lib/split": typeof lib_split;
  "lib/tariffs": typeof lib_tariffs;
  "lib/timeZone": typeof lib_timeZone;
  "lib/triggers": typeof lib_triggers;
  "lib/unavailability": typeof lib_unavailability;
  "lib/waitlist": typeof lib_waitlist;
  migrateOrphanNotes: typeof migrateOrphanNotes;
  migratePatientStatus: typeof migratePatientStatus;
  migratePractitioner: typeof migratePractitioner;
  migrateSeanceDuration: typeof migrateSeanceDuration;
  migrateSeanceSplit: typeof migrateSeanceSplit;
  migrateSeanceType: typeof migrateSeanceType;
  migrateTariffs: typeof migrateTariffs;
  migrateUserId: typeof migrateUserId;
  notes: typeof notes;
  patientList: typeof patientList;
  patients: typeof patients;
  payments: typeof payments;
  practitioners: typeof practitioners;
  reminders: typeof reminders;
  reports: typeof reports;
  seance: typeof seance;
  tariffs: typeof tariffs;
  unavailability: typeof unavailability;
  waitlist: typeof waitlist;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
