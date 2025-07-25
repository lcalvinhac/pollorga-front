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
import type * as invoice from "../invoice.js";
import type * as migrateUserId from "../migrateUserId.js";
import type * as notes from "../notes.js";
import type * as patient from "../patient.js";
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
  invoice: typeof invoice;
  migrateUserId: typeof migrateUserId;
  notes: typeof notes;
  patient: typeof patient;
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
