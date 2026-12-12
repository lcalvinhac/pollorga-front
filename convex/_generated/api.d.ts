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
import type * as invoice from "../invoice.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_duration from "../lib/duration.js";
import type * as lib_patientStatus from "../lib/patientStatus.js";
import type * as lib_seanceType from "../lib/seanceType.js";
import type * as lib_search from "../lib/search.js";
import type * as lib_split from "../lib/split.js";
import type * as migratePatientStatus from "../migratePatientStatus.js";
import type * as migrateSeanceDuration from "../migrateSeanceDuration.js";
import type * as migrateSeanceSplit from "../migrateSeanceSplit.js";
import type * as migrateSeanceType from "../migrateSeanceType.js";
import type * as migrateUserId from "../migrateUserId.js";
import type * as notes from "../notes.js";
import type * as patient from "../patient.js";
import type * as patientList from "../patientList.js";
import type * as patients from "../patients.js";
import type * as seance from "../seance.js";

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
  invoice: typeof invoice;
  "lib/auth": typeof lib_auth;
  "lib/duration": typeof lib_duration;
  "lib/patientStatus": typeof lib_patientStatus;
  "lib/seanceType": typeof lib_seanceType;
  "lib/search": typeof lib_search;
  "lib/split": typeof lib_split;
  migratePatientStatus: typeof migratePatientStatus;
  migrateSeanceDuration: typeof migrateSeanceDuration;
  migrateSeanceSplit: typeof migrateSeanceSplit;
  migrateSeanceType: typeof migrateSeanceType;
  migrateUserId: typeof migrateUserId;
  notes: typeof notes;
  patient: typeof patient;
  patientList: typeof patientList;
  patients: typeof patients;
  seance: typeof seance;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
