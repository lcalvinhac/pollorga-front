# pollorga-front: audit and upgrade plan

Audit date: 2026-12-07. Branch audited: `BR_FEAT_TASTE_SKILL`, working tree with uncommitted changes. No code was modified during the audit.

## 1. How the audit was run

| Check | Result |
|---|---|
| `tsc --noEmit` | 0 errors |
| `npx eslint .` on source files | 5 errors, 2 warnings |
| `npx eslint .` total | about 6,700 extra messages from `.next/`, because the flat config has no `ignores` |
| `npm run lint` (`next lint`) | 1 warning. It never lints `convex/`, `hooks/`, `store/`, `providers/`, `types/` or `middleware.ts` |
| ESLint MCP | Failed to load `eslint-config-next`, a rushstack patch error, so the CLI was used instead |
| SonarQube MCP | Not configured in this environment, so there is no quality gate data |

Source ESLint errors:

- `hooks/use-api-mutation.ts:4,8`: `no-explicit-any`
- `convex/patients.ts:40`: unused `error` variable
- `tailwind.config.ts:86`: two `require()` imports
- `components/email-template.tsx:11`: `<head>` element (warning)
- `convex/auth.config.js:1`: anonymous default export (warning)

Six read-only reviews ran in parallel. Four covered one module each: `convex/`, `app/`, `components/`, and `lib`/`hooks`/`store`/`providers`/`types` plus config. Two more were a type-design analysis and a simplification pass. The repo has no `src/`, so these top-level folders are the modules. The most severe findings were re-checked by hand against the code.

Impact: **H** means security, data loss or wrong money. **M** means a visible bug, performance cost or a class of bugs. **L** means hygiene.
Effort: **S** is under half a day. **M** is one to two days. **L** is more than two days or needs a data migration.

## 2. Findings by theme, in priority order

### 2.1 Security and authorization (CLAUDE.md rules 3 and 4)

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| S1 | `update` and `updateStatus` have no identity check and no ownership check. Any client can overwrite any patient by id. The patches are also not awaited. | `convex/patient.ts:64-102` | H | S |
| S2 | Note `update` and `remove` have no auth at all. These are clinical notes. | `convex/notes.ts:47-64` | H | S |
| S3 | Patient `remove` and séance `remove` check login but not ownership. Patient delete cascades to that patient's séances. | `convex/patient.ts:53-62`, `convex/seance.ts:108-118` | H | S |
| S4 | `update_billing_status` has no auth and trusts the `patientId` sent by the client. | `convex/seance.ts:120-157` | H | S |
| S5 | `patients.get_by_id` returns any patient without an ownership check. | `convex/patients.ts:27-41` | H | S |
| S6 | Three migration mutations are public and unauthenticated, and patch whole tables. | `convex/migrateUserId.ts` | H | S |
| S7 | `notes.add` links a note to any patient or séance id the client sends. | `convex/notes.ts:4-21` | M | S |
| S8 | `/api/send` has no `auth()` call and no input validation. Any signed-up user can send mail from `facturation@pollorga.org` to any address, with any attachment. Sign-up is public. | `app/api/send/route.ts` | H | S |
| S9 | `/api/send` logs the patient email, the message and the whole PDF. | `app/api/send/route.ts:11` | H | S |
| S10 | `/api/generate-pdf` renders any client HTML in Chromium with `networkidle0`. This allows server-side request forgery. There is no auth, no size limit and no timeout. | `app/api/generate-pdf/route.ts` | H | M |
| S11 | The invoice HTML puts names and the séance type in without escaping. It is then shown with `dangerouslySetInnerHTML`, and its global `<style>` leaks into the page. | `app/api/generate-invoice/route.ts`, `facturation/[patientId]/page.tsx:301` | M | S |
| S12 | The API routes return raw Resend and Puppeteer error objects to the client. | `app/api/send`, `app/api/generate-pdf` | L | S |
| S13 | Deleting a patient or a séance leaves its notes behind, so orphaned health data remains. | `convex/patient.ts:31-44`, `convex/seance.ts:46-64` | M | S |

### 2.2 Functional bugs found during the audit

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| B1 | Monthly billing prices "new" patients with `patient.status === "new"`, but that status is never written. The new-patient rate is never applied in totals, while the PDF uses a manual checkbox. | `convex/seance.ts:483` | H | S, plus a decision on what "new" means |
| B2 | The "payé" switch has no `checked` prop, so after a reload it does not show the stored state. | `facturation/page.tsx:227` | M | S |
| B3 | The server searches first names only, then the client filters on first or last name. A last-name search finds nothing. | `convex/patients.ts:15`, `patients-list.tsx:29-36` | M | S |
| B4 | `toISOString().split('T')[0]` on a local date gives the previous day in France. The sidebar calendar opens the wrong day, and the date of birth is stored in UTC. | `org-sidebar.tsx:18`, `last-seance.tsx:54`, `patient-form.tsx:27` | M | S |
| B5 | The time-slot check reruns on every render. `useApiMutation` returns a new object each render, so the `useCallback` and the effect fire again, and each call toggles `pending`. It also checks `defaultTime` instead of the time the user picked. Re-render loop: likely, confirm in the browser. | `seance-create-modal.tsx:53-86`, `hooks/use-api-mutation.ts` | M | S |
| B6 | The patient update is not awaited, so a failure still shows the success toast. | `patients/[patientId]/page.tsx:35-41` | M | S |
| B7 | `new Date("YYYY-MM-DD")` is parsed as UTC in several helpers and components. | `lib/utils.ts:29-31,61-62`, `seance-table.tsx`, `seance-status.tsx`, `generate-invoice` | L | S |
| B8 | `split_seance` skips the overlap check, and the update and split modals skip the availability check. | `convex/seance.ts:371-409`, `update-modal.tsx`, `split-seance-modal.tsx` | M | M |
| B9 | `DateSelect` shows today's date for an empty value but never sets it, so a new patient's `DoB` is saved as `""`. | `components/date-select.tsx:16-21` | M | S |
| B10 | The "Paramètres" link goes to `/settings`, which does not exist. | `user-menu.tsx:43` | L | S |

### 2.3 TypeScript practices and type design

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| T1 | `useApiMutation` takes `any` and returns untyped results, which removes Convex typing for every mutation call. This hid B6 and a `number` vs `string` mismatch in the time-slot state. | `hooks/use-api-mutation.ts` | H | S |
| T2 | `SeanceProps.type` is `"Bilan" \| "Séance"`, but the real values are `"Bilan"`, `"Bilan d'évolution"` and `"Suivi"`. A cast hides the mismatch. | `types/seance.ts`, `day.tsx:89` | M | S |
| T3 | Frontend types redeclare Convex documents with `id: string`, a different `duration` type, and so on. They should use `Doc<>`, `Pick<Doc<>>` and `Id<>`. | `seance-table.tsx:10-18`, `seance-status.tsx`, `generate-invoice/route.ts:5-9`, `store/use-patient-modal.ts` | M | S |
| T4 | Store setters take `value: string`, so `isRecurring` holds the string `"false"`, which is truthy. | `store/use-seance-modal.ts`, `seance-create-modal.tsx:318` | M | S |
| T5 | The schema stores closed sets as `v.string()`: séance `type`, patient `status`, and `duration`, a number stored as text that `parseInt(...) \|\| 0` turns into 0. | `convex/schema.ts` | M | L, needs a migration |
| T6 | `date` and `time` have no format check, but range queries compare them as strings. | all Convex mutations | M | S |
| T7 | Split state uses a boolean plus two optional ids, and billing uses two booleans. Both allow states that should be impossible. | `convex/schema.ts:30-32` | L | L, needs a migration |
| T8 | `Id<>` casts are repeated on route params and props. There is a `Map<string>` cast in `get_monthly_billing`, and `Record<string, unknown>` casts in pricing. | several | L | S |
| T9 | No Convex function declares a `returns` validator, and the auth boilerplate is copied about 25 times in three styles. | `convex/*` | M | M |
| T10 | Useful strict options are off: `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch`, `noImplicitOverride`. `typeRoots` points at a normal module folder. | `tsconfig.json` | M | M |
| T11 | `react` and `react-dom` are `^18`, but `@types/react` is 19, and the Next 15 App Router runs a vendored React 19. | `package.json` | L | M |

### 2.4 Performance

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| P1 | No table has a `userId` index, so every per-user query scans the whole table. | `convex/schema.ts` | H | S |
| P2 | `withIndex(...)` is called with no range and then followed by `.filter()`, which is effectively a full scan. `get_patient_next` uses no index at all. | `convex/seance.ts:133-141,260-352,455-464` | H | S |
| P3 | Each patient row opens 3 live queries, so 50 patients means about 150 subscriptions. Each agenda séance runs 2 more queries. | `patients-list.tsx:74-77`, `seance.tsx:16`, `seance-actions.tsx:54` | M | M |
| P4 | Chromium launches on every request, and "download" plus "send" render the same PDF twice. | `generate-pdf/route.ts`, `facturation/[patientId]/page.tsx` | M | M |
| P5 | Patient notes load every séance and run a `.find` inside `map`. The billing table does an O(n²) merge. | `patient-notes.tsx`, `seance-table.tsx:88-112` | L | S |
| P6 | Some pages have `"use client"` without needing it. The week is built with `useState` + `useEffect`. Month lists are rebuilt on every render. | `page.tsx`, `patients/page.tsx`, `agenda.tsx`, `date-select.tsx` | L | S |
| P7 | `TimePicker` imports framer-motion for a scroll effect that never runs. The Temporal polyfill ships to the client for two components. | `time-picker.tsx`, `agenda.tsx`, `day.tsx` | L | S |
| P8 | `convex/seance.ts` imports `@/lib/utils`, which pulls `clsx` and `tailwind-merge` into the Convex bundle. | `convex/seance.ts:6-7` | L | S |

### 2.5 Duplication and dead code

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| D1 | Unused Convex functions: `invoice.ts`, which is deprecated and has fake prices; `seance.get_by_id`, `seance_counts_by_date`, `get_patient_next` and `update_billing`. `patients.get_all` duplicates `get({search:""})`. | `convex/` | M | S |
| D2 | Three separate `Triggers` instances exist, and the one in `schema.ts` is dead. The trigger wrappers are rebuilt three times. | `schema.ts`, `patient.ts`, `seance.ts` | M | S |
| D3 | Patient logic is split across `patient.ts` and `patients.ts`. | `convex/` | L | S |
| D4 | Repeated logic: month range (×3), "is Bilan" (×7), date/time sort (×2), PDF fetch (×2), ConvexError message (×3), `runWithToast` (×5), `{month, year}` (×3), date formatters already in `lib/utils`. | several | M | M |
| D5 | The update and split modals copy each other, and the create modal uses a third date input. | `components/modals/` | M | M |
| D6 | Dead UI: the second `AlertDialog` in `note-modal.tsx`, `ui/popover.tsx`, `ui/tooltip.tsx`, `nextMonth` and `previousMonth`, the `PatientStatus.patientId` prop, and the unused `fileName` in generate-pdf. | several | L | S |
| D7 | Unused dependencies: `axios`, `fast-equals`, `react-smooth`, `@vercel/blob`, `tailwindcss-font-inter`, `@radix-ui/react-popover`, `@radix-ui/react-tooltip`, and the two `@typescript-eslint/*` packages. CLAUDE.md still says invoices are stored with `@vercel/blob`. | `package.json` | L | S |
| D8 | `.eslintrc.js` is ignored by ESLint 9 but still in the repo. | root | L | S |
| D9 | The invoice route keeps about 180 lines of CSS and template in one function, with the practitioner's identity hard-coded twice. The email template repeats the same inline styles. | `generate-invoice/route.ts`, `email-template.tsx` | L | M |

### 2.6 Issues introduced by the upgrade (re-audit of 2026-12-12, main at `79c349a`)

The re-audit found 45 findings fixed, 5 partly fixed (T9, T10, P1, P4, D4) and 1 not fixed (S13). Phase 8 closes them, together with these new issues:

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| N1 | `npm run lint` (`eslint .`) fails with about 22,700 errors whenever agent worktrees exist in `.claude/worktrees/`: the flat config does not ignore `.claude/**`, and ESLint 9 does not read `.gitignore`. `tsc` also type-checks the worktree copies. | `eslint.config.mjs`, `tsconfig.json` | M | S |
| N2 | `notes.get_seance_note` has had no caller since step 4.3. It is also the last notes function with the old auth style and a full-table `.filter`. | `convex/notes.ts:28-38` | L | S |
| N3 | `framer-motion` and `@js-temporal/polyfill` have not been imported since step 4.5, but are still dependencies. CLAUDE.md still lists and recommends them. | `package.json`, `CLAUDE.md` | L | S |
| N4 | `react-day-picker@8` declares React 18 at most in its peer dependencies, but React is now `^19` (step 7.2), so `npm ls` fails with `ELSPROBLEMS`. | `package.json`, `components/ui/calendar.tsx` | L | S |
| N5 | Outdated docs: CLAUDE.md still describes `npm run lint` as `next lint`, and a migration comment places the status trigger in `convex/seance.ts`. | `CLAUDE.md:30`, `convex/migratePatientStatus.ts:30` | L | S |

### 2.7 Agenda layout issues (GitHub #57 to #59, 2026-12-13)

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| A1 | The weekday header row is not aligned with the grid columns (#57). The header grid sits outside the `overflow-y-auto` container and the body grid inside it, so the scrollbar narrows only the body columns. `repeat(7,1fr)` also lets each grid's content widen its own columns. | `app/(dashboard)/_components/agenda.tsx:98-136` | M | S |
| A2 | The "08:00" label of the first grid row is partly hidden (#58). Hour labels are `absolute -top-2`, so the first one sticks out 8px above the scroll content and the scroll container cuts it off. | `app/(dashboard)/_components/agenda.tsx:119-126` | M | S |
| A3 | The sidebar calendar is 282px, 322px or 362px tall depending on the month (#59). react-day-picker shows 4 to 6 week rows, and one row is 40px (`h-8` plus `mt-2`). The calendar is pinned with `mt-auto`, so it also moves. | `app/(dashboard)/_components/org-sidebar.tsx:34`, `components/ui/calendar.tsx` | M | S |

## 3. Phased plan

Each step is meant to be one small pull request that can be merged on its own. Every step ends with `npm run lint`, `npm run build` and `tsc --noEmit`. After phase 2, `npm run lint` also covers `convex/` and the other folders. The repo has no automated tests, so each step lists what to check by hand.

### Phase 1: Close the security holes (urgent)

1. **Add a shared Convex auth helper.** Add `requireUserId(ctx)` and `getOwned(ctx, table, id, userId)` in a non-exported Convex module. Nothing else changes in this step. It fixes T9 partly and makes 1.2 to 1.4 one-line changes.
2. **Add ownership checks to patients.** Cover `patient.update`, `updateStatus` and `remove`, plus `patients.get_by_id`. Await the patches. Fixes S1, S3 and S5. Check by hand: a second Clerk account must get an error on another account's patient id.
3. **Add ownership checks to séances and notes.** Cover `seance.remove`, `update_billing_status` (filter by `userId` too), and notes `add`, `update` and `remove`. Fixes S2, S3, S4 and S7.
4. **Retire the migration mutations.** Turn them into `internalMutation`, or delete them, because `userId` is now required. Fixes S6.
5. **Lock down `/api/send`.** Call `auth()`, validate the body, and delete the payload `console.log`. Take a `patientId` and resolve the recipient email on the server, instead of trusting the client. Return generic errors. Fixes S8, S9 and S12.
6. **Lock down PDF generation.** Call `auth()`, cap the size, add a timeout, and block every outgoing request through `page.setRequestInterception`. Escape every value in the invoice template, and show the preview in a sandboxed `<iframe srcDoc>`. Fixes S10, S11 and S12. A later version can build the HTML on the server from séance ids (see 6.3).

### Phase 2: Lint and type baseline

1. **Fix the ESLint config.** Delete `.eslintrc.js`. Add `ignores` for `.next/**`, `convex/_generated/**` and `next-env.d.ts`. Change the `lint` script to `eslint .`. Fix the 5 source errors, which include `any` in `useApiMutation` (see 2.2). Fixes D8 and closes the lint gaps.
2. **Type `useApiMutation`.** Make it generic with `FunctionReference<"mutation">`, `FunctionArgs` and `FunctionReturnType`, and keep `mutate` stable with `useCallback`. Fix the type errors this reveals, for example B6 and the time-slot state type. Fixes T1 and the root cause of B5.
3. **Use Convex types in the frontend.** Replace `SeanceProps`, the local `Seance` interfaces, `PatientInfo` and the `Id` casts with `Doc<>`, `Pick<>` and `Id<>`. Make the store setters generic. Fixes T2, T3, T4 and T8.
4. **Turn on stricter compiler options.** Enable `noUncheckedIndexedAccess` and `noFallthroughCasesInSwitch` and fix the fallout. Remove `./types` from `typeRoots`. Fixes T10.
5. **Optional: type-aware linting.** Add typescript-eslint `recommendedTypeChecked` with `no-floating-promises` and `consistent-type-imports`.

### Phase 3: Functional bug fixes

1. **Fix new-patient pricing.** First decide what "new patient" means: a field on the patient, or derived from the date of the first séance. Then use the same rule for the monthly totals and the PDF. Fixes B1. If a field is added, it needs a migration that backfills it. **Decided:** derived, no stored field. The new-patient rate applies to the patient's first séance (`NEW_PATIENT_SEANCE_COUNT = 1` in `lib/pricing.ts`), all types counted, split-off parts excluded; computed in Convex (`getNewPatientSeanceIds`) for both totals and PDF.
2. **Fix the "payé" switch.** Bind `checked` to the stored state. Fixes B2.
3. **Fix patient search.** Search first and last name on the server and remove the client-side filter. Optionally add a `searchIndex`. Fixes B3.
4. **Fix date shifts.** Replace `toISOString()` and `new Date("YYYY-MM-DD")` with the local-safe helpers already in `lib/utils`. Fixes B4 and B7.
5. **Clean up the séance modal.** Keep a single source of truth for date and time, check the slot against the time the user picked, and use one `conflict` state. Fixes B5.
6. **Fix smaller form bugs.** Await `updatePatient` and handle failure (B6). Make `DateSelect` derive its value from props (B9). Hide the `/settings` link (B10).
7. **Check overlaps on split and move.** Call `findOverlap` in `split_seance`. Share the slot fields and availability check across the create, update and split modals. Fixes B8 and D5.

### Phase 4: Performance

1. **Add indexes.** Add `by_user` to patients and notes, `by_user_date` and `by_user_patient_date` to séances, and `by_seance` to notes. Adding an index needs no data migration. Fixes P1.
2. **Use the indexes.** Rewrite the séance queries to put their conditions in the index range and keep only leftover conditions in `.filter`. Use `.first()` instead of collecting everything to test whether a list is empty. Fixes P2. Check by hand that sort order is unchanged on the agenda, billing and last-séance views.
3. **Use aggregated queries.** Add one Convex query for the patient list (last séance, note flag, billing status), one for the agenda week, and return the séance date with each note. Fixes P3 and P5.
4. **Generate each PDF once.** Reuse the PDF generated on the client for both download and send, or have one server endpoint do both. Fixes P4.
5. **Trim client bundles.** Remove needless `"use client"`, framer-motion in `TimePicker`, the Temporal polyfill on the client, and `@/lib/utils` from the Convex bundle. Fixes P6, P7 and P8.

### Phase 5: Domain types in the schema (needs migrations)

Use `convex/migrateUserId.ts` as the pattern, as an `internalMutation`. Each step goes in two deploys: first widen the schema and backfill, then narrow it.

1. **Add date and time format checks.** Validate `date` and `time` with a shared regex in every mutation. No migration is needed. Fixes T6.
2. **Restrict patient `status`.** Change it to `v.union(v.literal("pending"), v.literal("active"), v.literal("completed"))` after auditing existing values. Fixes part of T5.
3. **Restrict séance `type`.** Derive `SeanceType` from `PRICES` and use it in the schema, the arguments and the UI. First audit stored values, for example any old `"Séance"`. Fixes part of T5.
4. **Store `duration` as a number of minutes.** Convert the stored strings and reject values of zero or below. Fixes part of T5.
5. **Optional: model split state as a union.** Replace `isSplitted`, `parentSeanceId` and `childSeanceId` with one optional `split` field, `{ role: "original", partId }` or `{ role: "part", originalId }` (`convex/lib/split.ts`). Fixes the split half of T7. Billing stays as two booleans: all four `isBilled` / `isPayed` combinations are produced by the app (direct payment, `mark_billed`, the paid toggle), so a union would rule nothing out.

### Phase 6: Dead code and simplification

1. **Remove unused Convex code.** Delete `invoice.ts`, the unused séance functions and `patients.get_all`. Keep a single triggers module, and merge `patient.ts` into `patients.ts`. Update the CLAUDE.md file list. Fixes D1, D2 and D3.
2. **Extract shared helpers.** Move pure helpers into `lib/`: `monthRange`, `isBilanType` and the duration constants, `compareSeanceDateTime`, `convexErrorMessage`, `formatEuros`, `computeBillingStats` and `recurringDates`. Then replace the copies. Fixes D4.
3. **Split the invoice and email templates.** Pull out CSS and practitioner constants, a `renderSeanceRows` function, and an `escapeHtml` function (already needed in 1.6). Move `email-template.tsx` out of `components/`. Fixes D9.
4. **Delete dead UI.** Remove the dead `AlertDialog`, `popover`, `tooltip`, unused props and helpers. Fixes D6.

### Phase 7: Dependencies

1. **Remove unused dependencies.** Remove the packages listed in D7, and fix the storage line in CLAUDE.md.
2. **Align versions.** Match `eslint-config-next` to `next`. Move `react` and `react-dom` to `^19` to match the types and the Next 15 runtime. Fixes T11. Run the full manual smoke test afterwards.
3. **Document the Puppeteer dev-only branch.** Note that the non-Vercel branch imports the dev-only `puppeteer` package. Optionally move `typescript` off its exact pin.

### Phase 8: Finalization

These steps close what the re-audit of 2026-12-12 left open (see 2.6). Do 8.1 first: until it is merged, the lint gate fails locally. 8.2 and 8.3 both change `package.json` and the lockfile, so merge them one after the other. Do 8.6 after 8.5. The other steps are independent.

1. **Set the lint and typecheck scope.** Add `".claude/**"` to the ESLint `ignores` and `".claude"` to the `tsconfig.json` `exclude`. Fixes N1. Check by hand: with worktrees present, `npm run lint` exits 0, and `tsc --noEmit` still reports a deliberate type error in a scratch file.
2. **Clean up dependencies and docs.**
   - Uninstall `framer-motion` and `@js-temporal/polyfill`. Keep `@react-email/render`: `resend` needs it as an optional peer for its `react:` option.
   - In CLAUDE.md, drop framer-motion from the stack, describe `npm run lint` as `eslint .`, and point date handling to `date-fns` and `lib/time.ts`.
   - Fix the trigger location in the comment of `convex/migratePatientStatus.ts`.
   - Fixes N3 and N5.
3. **Upgrade `react-day-picker` to v9.** Rewrite `components/ui/calendar.tsx` with the v9 API (`classNames` keys, `components.Chevron`), checking the v9 docs first. Fixes N4. Check by hand: `npm ls` exits 0. On `/agenda`, the sidebar calendar shows French months, and a click on a day opens `/agenda?date=YYYY-MM-DD` for the local day.
4. **Delete a séance's notes with it.**
   - In the `"seances"` delete trigger of `convex/lib/triggers.ts`, delete the séance's notes through `by_seance`. A patient delete already cascades to its séances, so their notes go too.
   - Add `convex/migrateOrphanNotes.ts`: `auditOrphanNotes` (`internalQuery`, counts only) and `deleteOrphanNotes` (`internalMutation`, dry run by default). A note is an orphan when its séance or its patient is missing or belongs to another `userId`.
   - Run it on dev, then on prod, and record the counts in the file header.
   - Fixes S13. Check by hand: deleting a séance that has a note removes the note from the patient page, and the audit reports 0 orphans.
5. **Finish the index migration and remove dead code.** In `patients.get`, use the `by_user` index instead of `.filter`. Delete `notes.get_seance_note`. Fixes the rest of P1, and N2. Check by hand: the patient selectors in billing and in the séance modal are unchanged.
6. **Use one auth style and add return validators.**
   - Replace the remaining inline `getUserIdentity()` checks in `convex/seance.ts` with `requireUserId`, and with `getOwned` where a document's owner is checked.
   - Add a `returns` validator to every public query and mutation. Use `doc(schema, table)` from `convex-helpers/validators` for documents, plus a `v.object` for the extra fields, and `v.null()` for mutations that return nothing.
   - Do not change what any function returns.
   - Fixes T9. Check by hand: a wrong validator fails at runtime, so open every page (agenda, patient list, patient page and notes, billing).
7. **Enable `noImplicitOverride`** in `tsconfig.json` and fix the fallout. Fixes the rest of T10.
8. **Colour every Bilan the same way.** Use `isBilanType` from `lib/seance.ts` instead of `type === "Bilan"` in `seance.tsx` and `seance-table.tsx`. Fixes the rest of D4. Check by hand: a "Bilan d'évolution" takes the Bilan colour in the agenda and in the billing table.
9. **Reuse Chromium across warm invocations.**
   - In `generate-pdf/route.ts`, cache the browser at module level and launch a new one only if there is none yet or it has disconnected.
   - Open and close one page per request, and reset the cache if a launch fails.
   - Keep the `process.env.VERCEL` branch, the request interception and the timeouts.
   - Fixes the rest of P4. Check by hand: a second render is faster, two renders can run at once, and a request after a timeout still works.

### Phase 9: Agenda layout

These steps fix the GitHub issues #57 to #59 (see 2.7). 9.1 and 9.2 touch different files and can run in parallel.

1. **Align the agenda header with the grid.**
   - In `agenda.tsx`, move the header row inside the scroll container as its first child, `sticky top-0 z-10 border-b bg-card`, above the séance blocks (`z-[1]`).
   - Use one column template for the header and the body, `grid-cols-[4rem_repeat(7,minmax(0,1fr))]`, and drop the redundant `w-16` widths.
   - Put top padding on each column of the body grid (`*:pt-2`), not on the scroll container or the grid itself, so the first hour label is not cut off, the sticky header stays at the top and the day borders reach the header.
   - Make the scroll container `flex flex-col` and the body grid `flex-1` (instead of `h-full`), so the day columns reach the bottom on a tall screen without adding a scrollbar.
   - Fixes A1 and A2 (#57, #58). Check by hand: with classic scrollbars, every weekday header lines up with its column at 1920px and 1280px wide; on a screen taller than the grid, the day borders reach the bottom; scrolling keeps the header above séance blocks; "08:00" shows in full and each hour label sits on its line up to 20:00; séances start at the right slot and clicking a slot opens "Ajouter une séance" with the right time; today is still highlighted in the header.
2. **Give the sidebar calendar a fixed height.** Pass `fixedWeeks` to `<Calendar>` in `org-sidebar.tsx`, so it always renders 6 weeks. Leave `components/ui/calendar.tsx` unchanged. Fixes A3 (#59). Check by hand: the calendar keeps the same height across months, including a 4-week month (February 2027), a 5-week month (January 2027) and a 6-week month (August 2027); the 6th row's next-month days are greyed out like other outside days; clicking a day still opens `/agenda?date=YYYY-MM-DD` for the local day.

After the last step, run the audit again (section 1, then every ID from S1 to D9 and from N1 to N5), update the audit date at the top of this file, and run the full manual smoke test with two Clerk accounts.

### Optional, but it would make phases 3 to 6 safer

Add Vitest for the pure helpers in `lib/`: pricing, date ranges and overlap detection. It needs no browser and no Convex. This is a proposal only. No test runner exists today, and adding one is a project decision.

## 4. Suggested order and parallelism

- Phase 1 goes first and in full. Steps 1.2 to 1.6 can be done in parallel after 1.1.
- Phase 2.1 is small and protects everything that follows, so do it early.
- Phases 3 and 4 can run in parallel once phase 2.2 is merged.
- Phase 5 depends on decisions such as B1 and the existing data values, so plan it on its own.
- Phases 6 and 7 can be done whenever there is time.
- Phase 8 comes last. Step 8.1 goes first, 8.2 and 8.3 are merged one after the other, and 8.6 comes after 8.5.
- Phase 9 fixes the agenda layout issues #57 to #59. Its two steps are independent and can run in parallel.
