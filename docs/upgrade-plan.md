# pollorga-front: audit and upgrade plan

Latest audit: 2026-12-22, a visual audit (`ui-ux-pro-max`) of `main` at `3760c17`, after features F1 to F4.3. Its results are in 1.8 and 2.17, and phases 34 to 37 fix them. Report: `.audit/reports/2026-12-22-visual-audit.md`. No code was modified during this audit.

Previous `ux-audit`: 2026-12-18, of `main` at `4b881b7`, after phases 22 to 26 (prompt 8 of `docs/ui-upgrade-prompts.md`). It checks every V, T and U29, and U60 to U65. Its results are in 1.7 and 2.15, and phase 27 fixes them. Report: `.audit/reports/2026-12-18-final-ux-audit.md`. No code was modified during this audit.

Previous audits: 2026-12-17, of `main` at `57d940a`, after phase 21. A visual audit (`ui-ux-pro-max`), a brand charter and a design-system audit, written up in `.audit/reports/2026-12-17-visual-audit.md`, `docs/brand-guidelines.md` and `docs/design-system.md`. Their results are in 1.6 and 2.14, and phases 22 to 26 fix them. No code was modified during these audits.

Previous `ux-audit`: 2026-12-15, of `main` at `501d90d`, after phase 20. Its results are in 1.5 and 2.13.

Previous `ux-audit`: 2026-12-14 (late night), of `main` at `a2aa1cc` after phase 19. Its results are in 1.4 and 2.12.

Previous `ux-audit`: 2026-12-14 (night), of `main` at `eeaaa40` after phase 18. Its results are in 1.3 and 2.11.

Previous re-audit: 2026-12-14 (evening), of `main` at `7d31183` after phases 14 to 17. Its results are in 1.2 and 2.10.

Earlier re-audit: 2026-12-14, of `main` at `9974d06` after step 13.4. Its results are in 1.1 and 2.9.

First audit: 2026-12-07, on branch `BR_FEAT_TASTE_SKILL`, a working tree with uncommitted changes.

UX audit date: 2026-12-13. It was a live walkthrough of `main` after phase 9, written up in `.audit/reports/2026-12-13-ux-audit.md`. Its findings are in 2.8, and phases 10 to 13 fix them.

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

### 1.1 Re-audit of 2026-12-14

| Check | Result |
|---|---|
| `tsc --noEmit` | 0 errors, with 9 agent worktrees present in `.claude/worktrees/` |
| `npm run lint` (`eslint .`) | exit 0, no messages. It covers every folder, including `convex/` |
| `npm run build` | exit 0, 12 routes, including `/settings`, `/sign-in` and `/sign-up` |
| `npm ls` | exit 0 |
| `npx convex dev --once` | functions pushed to the dev deployment with no error |
| Manual smoke test with two Clerk accounts | Pass, on the production build (`next start`) and the Convex dev deployment. See 2.9 |
| `ux-audit` skill, persona `solo-practitioner` | Fail: 3 High, from 2 axe "serious" violations and 1 layout collapse. Report: `.audit/reports/2026-12-14-ux-audit.md`. Its findings are U30 to U43 in 2.9 |

Each ID from S1 to D9, N1 to N5 and U1 to U29 was checked against the code, and the UI ones were also checked in the browser.

### 1.2 Re-audit after phases 14 to 17 (2026-12-14, `main` at `7d31183`)

| Check | Result |
|---|---|
| `tsc --noEmit` | 0 errors |
| `npm run lint` (`eslint .`) | exit 0, no messages |
| `npm run build` | exit 0, 13 routes |
| `npm ls` | exit 0 |
| `npx convex dev --once` | functions pushed to the dev deployment with no error (17.2 dropped `seances.by_date`) |
| Manual smoke test with two Clerk accounts | Pass, including the invoice numbering, on the production build (`next start`) and the Convex dev deployment. See 2.10 |
| `ux-audit` skill, persona `solo-practitioner` | Fail: 1 Critical and 2 High, all from axe-core run with a dialog or a menu open, which the earlier runs did not do. Phase 14's own gates are cleared: no layout collapse (U30), and axe reports 0 critical and 0 serious on the 8 routes at 1440 and 375 px (U31, U32). Report: `.audit/reports/2026-12-14-phase17-ux-audit.md`. Its findings are U44 to U50 in 2.10 |

Each ID from S1 to D9, N1 to N9 and U1 to U43 was checked against the code. The UI ones from phases 14 to 16 were walked in the browser, together with a regression sample of the earlier ones (U1, U3, U16, U19, U24).

### 1.3 `ux-audit` after phase 18 (2026-12-14, `main` at `eeaaa40`)

| Check | Result |
|---|---|
| `npm run build` | exit 0, 13 routes |
| `npx convex dev --once` | functions pushed to the dev deployment with no error |
| `ux-audit` skill, persona `solo-practitioner` | Fail: 3 High, all axe "serious", from lists and pickers opened inside the dialogs, which no earlier run opened. Phase 18's gates are cleared: across 93 axe runs (30 on routes, 63 with a menu, dialog, list or picker open) there is no `button-name`, `label` or `color-contrast` violation, and no `aria-hidden-focus` with a menu open (U44 to U46). Report: `.audit/reports/2026-12-14-phase18-ux-audit.md`. Its findings are U51 to U55 in 2.11 |

U44 to U50 were checked in the browser. `tsc --noEmit` and `npm run lint` were not rerun: phase 18's PRs ran them.

### 1.4 `ux-audit` after phase 19 (2026-12-14, `main` at `a2aa1cc`)

| Check | Result |
|---|---|
| `npm run build` | exit 0, 13 routes (production build in a separate worktree, served on port 3001) |
| Convex | not pushed: phase 19 changed no file under `convex/` |
| `ux-audit` skill, persona `solo-practitioner` | Fail: 1 High, on the billing page's patient list, which no earlier run opened (axe "serious" `scrollable-region-focusable` and `aria-hidden-focus`, and the list overflows a 375 px viewport by 277 px). Phase 19's gates are cleared: across 103 axe runs (30 on routes, 73 with a menu, dialog, list or picker open, 21 of them on the native date lists), the only serious violations are on that list. Performance on `/agenda`: LCP 2.05-2.28 s, CLS 0, INP 56-72 ms. Report: `.audit/reports/2026-12-14-phase19-ux-audit.md`. Its findings are U56 to U59 in 2.12 |

U51 to U55 were checked in the browser. `tsc --noEmit` and `npm run lint` were not rerun: phase 19's PRs ran them.

### 1.5 `ux-audit` after phase 20 (2026-12-15, `main` at `501d90d`)

| Check | Result |
|---|---|
| `npm run build` | exit 0, 13 routes (production build in a separate worktree, served on port 3001) |
| Convex | not pushed: phase 20 changed no file under `convex/` |
| `ux-audit` skill, persona `solo-practitioner` | Fail: 1 Critical (axe `label` on the patient page's inline note editor, which no earlier run opened) and 1 High (the billing page collapses below 1024 px, which the earlier layout checks did not detect). Phase 20's gate is cleared: axe is clean with the billing patient list focused and open. Across 115 axe runs (30 on routes, 85 with an overlay open or a state changed), the note editor is the only critical or serious violation. Performance on `/agenda`: LCP 2.12-2.37 s, CLS 0, INP 48-64 ms. Report: `.audit/reports/2026-12-15-phase20-ux-audit.md`. Its findings are U60 to U65 in 2.13 |

U56 to U59 were checked in the browser. `tsc --noEmit` and `npm run lint` were not rerun.

### 1.6 Visual, brand and design-system audits after phase 21 (2026-12-17, `main` at `57d940a`)

Prompts 1 to 3 of `docs/ui-upgrade-prompts.md`.

| Check | Result |
|---|---|
| `npm run build` | exit 0, 13 routes (production build in a separate worktree, served on port 3001) |
| Visual audit (`ui-ux-pro-max`), persona `solo-practitioner` | 7 routes at 375, 768 and 1440 px, in normal, empty, loading (throttled network) and error states, plus sign-in and three dialogs. 16 findings, V1 to V16. Report: `.audit/reports/2026-12-17-visual-audit.md`, evidence in `.audit/evidence/2026-12-17-visual/` |
| Brand charter (`brand`) | Decisions: the palette is kept for now and reviewed with the logo; adjectives « rassurant, chaleureux, sobre »; the invoice and the email carry the practitioner's identity. 32 gaps, B1 to B32. `docs/brand-guidelines.md` |
| Design system (`design-system`) | `validate-tokens.cjs` on `app/` and `components/`: 79 hits in the invoice and the email (allowed embedded CSS, off-palette colours), 3 false positives in `chart.tsx`. Contrast of every text and background pair, states of every primitive measured in the browser. 17 gaps, T1 to T17. `docs/design-system.md` |

U60 to U65 (phase 21) were not rechecked. The `ux-audit` after phase 21 has not been run. `tsc --noEmit` and `npm run lint` were not rerun.

The V, B and T numbers of 2.14 and of phases 22 to 26 are those of the visual audit report, `docs/brand-guidelines.md` and `docs/design-system.md`. They are not the older V, B and T codes of sections 2.2 to 2.8 (for example « V2, PR1 » in U25).

### 1.7 `ux-audit` after phases 22 to 26 (2026-12-18, `main` at `4b881b7`)

Prompt 8 of `docs/ui-upgrade-prompts.md`, same method as prompt 0 (1.5).

| Check | Result |
|---|---|
| `npm run build` | exit 0, 13 routes plus the icons (production build in a separate worktree, served on port 3001) |
| `npm run lint`, `tsc --noEmit` | exit 0, exit 0 |
| Convex | not pushed: since phase 21 the only change under `convex/` is the wording of `EMAIL_INVALID` |
| `ux-audit` skill, persona `solo-practitioner` | Fail: 1 High (axe serious `scrollable-region-focusable` on `/facturation` for a month without séances at 375 px), 3 Medium, 3 Low. 91 axe runs (34 on routes, 57 with a menu, dialog, list, picker or state open), no other critical or serious violation. 0 reportable console error or warning, 0 5xx, no layout collapse from 375 to 1920 px. Performance on `/agenda`: LCP 1.58-1.63 s, CLS 0, INP 56-80 ms. Accounts « Audit A » (503 patients) and « audit-solo » (no patient). Findings U66 to U72 in 2.15 |
| V, T, U29, U60 to U65 | V1 to V16 fixed except V8 (partly fixed, still open: U67). T1 to T17 fixed. U29 fixed. U60 to U65 fixed. No regression. Proof per ID in the report; before/after montages in `.audit/evidence/2026-12-18-final/compare/` |

### 1.8 Visual audit after features F1 to F4.3 (2026-12-22, `main` at `3760c17`)

Skill `ui-ux-pro-max` 2.15.0, priorities 1 to 10, without `--design-system` (the brand exists). Report: `.audit/reports/2026-12-22-visual-audit.md`.

| Check | Result |
|---|---|
| `npm run build` | exit 0, served by `next start -p 3002` (port 3001 was held by the `next-server` of an earlier session, left running) |
| Accounts | « Audit A » (503 patients on 2026-12-18) and « audit-solo » were both found empty on the Convex dev deployment. Empty states were captured as found. For the normal state, a synthetic set was created on « Audit A » through the Convex mutations (12 patients with accents and one very long name, 25 séances from October to December, one payment, one note, one missed séance, two waitlist entries), then deleted: 0 patient and 0 séance left, payment removed, no e-mail sent |
| Coverage | Home, agenda, patient list and waitlist, patient page, billing overview and « Impayés », billing for one patient, reports, settings, 404, at 375, 768 and 1440 px; normal, empty, loading (throttled network) and error (unknown id, invalid query parameters) states; séance, patient, deletion and payment dialogs, row and séance menus; `/sign-in` signed out. `error.tsx` could not be triggered and was judged from the code |
| Skill searches | 2 to 5 words each, `--domain ux`, `chart`, `icons` and `--stack nextjs`, `shadcn`. Off-topic results discarded; three searches without a usable result fell back on the rules of `references/quick-reference.md` (`bottom-nav-limit`, `icon-style-consistent`, `empty-data-state`) |
| Earlier findings | U67 fixed (the patient list fits 375 px). U66 partly fixed: no empty table any more, but an empty month still says « Aucune séance ce mois-ci » three times (A23) |
| Result | 25 findings, A1 to A25 in 2.17. Evidence: `.audit/evidence/2026-12-22-visual/` (`shots/`, `empty/`, contact sheets, `sweep.json`, `dialogs.json`, `scripts/` including `seed.mjs` and `cleanup.mjs`) |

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

### 2.8 UX findings (audit of 2026-12-13)

The audit walked the app as a solo practitioner, on a 1280-1440 px laptop and a 375 px phone, and its verdict was Fail. The audit reuses IDs that already mean something else in this plan (S1, P1, D1...). Its findings are therefore numbered U1 to U29 here, and the "Audit" column gives the report's ID. Impact uses this plan's H/M/L scale, and the audit's own severity stays in the report. H3 is left out: those console warnings come from `next dev` only and are absent from the production build.

| # | Audit | Finding | Where | Impact | Effort |
|---|---|---|---|---|---|
| U1 | H4 | "Annuler" on the patient page keeps the discarded edit in the form, so a later "Enregistrer" saves it. | `patients/[patientId]/page.tsx:26-35,87` | H | S |
| U2 | D1 | The trash icon deletes a clinical note in one click, with no confirmation and no toast. | `patients/components/patient-notes.tsx:80-87` | H | S |
| U3 | H5 | "Envoyer avec ce message" sends at once, and neither send dialog shows the recipient's address. | `facturation/[patientId]/page.tsx:292-332` | H | S |
| U4 | H6, L4 | After "Payé" the billing cards contradict each other: "40 € encaissés" next to "Séances facturées 0" and "Aucune séance facturée". "Encaissés" counts direct-payment séances that have not happened yet. Labels read "1 séances" and "0.0 %". | `facturation/page.tsx:124,157`, `lib/billing.ts`, `convex/seance.ts` (`get_monthly_billing`) | H | S |
| U5 | H2 | Every account's invoices and emails are signed by the hard-coded practitioner in `lib/practitioner.ts`. | `lib/practitioner.ts`, `generate-invoice/invoice-template.ts:46-48`, `send/route.ts`, `send/email-template.tsx` | H | L, needs a new table |
| U6 | L6 | `/sign-up` returns 404 although the middleware lists it as public. There is no `app/sign-in` either: sign-in uses Clerk's hosted pages. | `middleware.ts:3` | L | S |
| U7 | H1 | Below 1024 px there is no navigation at all. At 375 px the agenda's 7 columns are unreadable, and at 768 px `/patients` scrolls sideways. | `_components/org-sidebar.tsx:24`, `_components/agenda.tsx` | M | M |
| U8 | M9 | The only logout button (`UserButton`) is on the Patients page. | `patients/page.tsx:13` | M | S |
| U9 | M2 | The agenda has no visible way to book a séance: the entry point is a 16 px grid row. Its 364 slot triggers are unfocusable `div`s that carry `aria-expanded` with no role, an axe-core critical violation. | `_components/agenda.tsx:86-99`, `_components/day.tsx:174-180` | M | M |
| U10 | K1 | The time picker cannot be used with a keyboard: its times are `div`s, and focus is trapped on a close button announced in English, "Close". A keyboard user can neither book nor move a séance. | `components/time-picker.tsx:46-55`, `components/ui/dialog.tsx:49` | M | S |
| U11 | K2 | In the patient row menu, "Ajouter une séance" and "Supprimer" cannot be reached with the arrow keys or Tab. | `components/patient-actions.tsx:64-75,131-141` | M | S |
| U12 | L5 | Controls without an accessible name (axe-core critical): the 3 date-of-birth selects, the "Règlement direct" checkbox (its `htmlFor` has no matching `id`) and the billing patient select. "Règlement direct" is not explained, and "Bihebdomadaire" reads as twice a week while the code repeats every 2 weeks. | `components/date-select.tsx:90,101,112`, `components/patient-form.tsx:104-109`, `facturation/[patientId]/page.tsx:258`, `modals/seance-create-modal.tsx:268` | M | S |
| U13 | A4, A5 | The grey billing badges have a 4.38:1 contrast. The billing progress bar and the chart `svg` have no accessible name. | `_components/seance-status.tsx:56`, `facturation/page.tsx` | M | S |
| U14 | M1, M5 | An invalid email and a blank last name are saved. Form errors only show in a corner toast, never next to the field. | `components/patient-form.tsx:80-89`, `convex/patients.ts:42-66`, `modals/patient-create-modal.tsx:21-24`, `modals/seance-create-modal.tsx:108-127` | M | S |
| U15 | (code only) | Ticking "Récurrence ?" without picking a frequency creates a single séance, with no warning. | `modals/seance-create-modal.tsx:132-134` | M | S |
| U16 | D2 | The patient delete dialog does not name the patient, its confirm button is a neutral "Confirmer", and it does not mention the non-destructive "Terminé" status, although the delete takes the billing history with it. | `components/patient-actions.tsx:131-141`, `modals/confirm-modal.tsx` | M | S |
| U17 | M7 | "Télécharger le PDF" takes about 4 s, with no change on screen. | `facturation/[patientId]/page.tsx:304-307` | M | S |
| U18 | M6, L12, V1 | Four grey skeleton bars never resolve on the invoice page. An empty month shows bare table headers and "0séances ce mois-ci". With 57 patients the ring chart is centred 1467 px down the page. | `facturation/components/seance-table.tsx:151-155`, `facturation/page.tsx:141-143,206` | M | S |
| U19 | S1 | A reload loses the agenda week and the billing month. After a sidebar date pick, "Aujourd'hui" leaves a stale `?date=` in the URL. | `_components/agenda.tsx:36,58-68`, `facturation/page.tsx:40` | M | S |
| U20 | P1 | The séance modal's patient select lists all patients (500 in the test) in creation order, with no search. Typeahead only matches the start of the first name. | `modals/seance-create-modal.tsx:183-198` | M | M |
| U21 | M8 | A full-screen splash hides the app on every hard load while auth loads: 2.5 s normally, 9 s on a slow network. | `providers/convex-client-provider.tsx:25` | M | M |
| U22 | L1 | Dates use three formats: ISO in the notes and the invoice table, "08 Déc. 2026" in the patients list. | `patients/components/patient-notes.tsx:67`, `generate-invoice/invoice-template.ts:30`, patients list | L | S |
| U23 | L2, L3 | "Jour" is clipped to "Jou", and the selected month is lowercase while the list is capitalised. The duration select stays blank. | `components/date-select.tsx:84,90`, `modals/seance-create-modal.tsx:216-242` | L | S |
| U24 | M4 | Escape discards the new-patient draft. | `store/use-patient-modal.ts:27`, `modals/patient-create-modal.tsx:41` | L | S |
| U25 | V2, PR1 | 45-minute séance blocks wrap the name on 3 lines and cut the type to "S…". Printing the agenda prints the sidebar and cuts the day at 16:45. | `_components/seance.tsx:46`, `_components/org-sidebar.tsx`, `_components/agenda.tsx` | L | S |
| U26 | P2, L8 | The patients list cannot be sorted, its search ignores the email column, and it renders nothing while loading. | `convex/patientList.ts`, `_components/patients-list.tsx:34` | L | M |
| U27 | L9 | The patient page has no back link and no list of the patient's séances. | `patients/[patientId]/page.tsx:64` | L | M |
| U28 | S2 | A malformed patient or billing id shows the error boundary and logs a console error, and an unknown route shows Next's English 404. | `app/` (no `not-found.tsx`), `app/(dashboard)/error.tsx` | L | S |
| U29 | L7 | The sidebar logo is a "Logoipsum" placeholder, and the home Facturation card shows an English screenshot. | `public/logo.svg`, `public/facturation.svg` | L | S, needs assets |

### 2.9 Re-audit of 2026-12-14 (main at `9974d06`)

Status of every earlier finding, checked in the code:

| IDs | Status | Evidence |
|---|---|---|
| S1 to S7 | Fixed | Every public query and mutation calls `requireUserId`, and `getOwned` checks the owner of any id the client sends (`convex/lib/auth.ts`). The migrations are `internalMutation`. `notes.add` checks that the séance belongs to the patient. |
| S8, S9, S12 | Fixed | `/api/send` calls `auth()`, validates the body, reads the recipient on the server through `patients.get_by_id`, logs only error names and returns generic French errors. |
| S10 | Fixed | `/api/generate-pdf` checks auth and size, disables JavaScript, blocks every non-`data:` request and has timeouts. |
| S11 | Fixed | The invoice template escapes every value, and the preview is an `<iframe sandbox="" srcDoc>`. |
| S13 | Fixed | The `seances` delete trigger deletes the séance's notes (`convex/lib/triggers.ts`). |
| B1 to B10 | Fixed | New-patient pricing comes from `getNewPatientSeanceIds`. The paid switch has `checked`. No `toISOString()` date remains, and dates are parsed with `parseLocalDate`. The only other `new Date(string)` is in `assertValidDoB`, which checks validity and not the day. Date and time are validated in every séance mutation. "Paramètres" goes to `/settings`, which exists. |
| T1 to T11 | Fixed | `useApiMutation` is generic. The schema uses validators for type, status, duration and split. Every public function has a `returns` validator. `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch` and `noImplicitOverride` are on. React and its types are 19. The 3 `Record<string, unknown>` casts left in `app/api/` parse unknown JSON, which is their purpose. |
| P1 to P8 | Fixed | Every per-user query uses a `userId` index. The patients list and the agenda each use one query. Chromium is cached across requests. `convex/` imports only `lib/time.ts`, `lib/pricing.ts` and `lib/seance.ts`, which have no runtime imports. |
| D1 to D9 | Fixed | The dead functions and files are gone, there is one `Triggers` instance, `isBilanType` is used everywhere, and the invoice CSS is in `invoice-styles.ts`. Two D7 packages are back for a reason: `@typescript-eslint/*` for the type-aware rules (step 2.5) and `@radix-ui/react-popover` for the patient picker (11.4). |
| N1 to N5 | Fixed | See 1.1 for N1 and N4. `get_seance_note` is gone, `framer-motion` and the Temporal polyfill are gone, and the migration comment points to `convex/lib/triggers.ts`. |
| U1 to U28 | Fixed | Each fix named in phases 10 to 13 is in place, and each one was walked in the browser during the smoke test or the `ux-audit` run. |
| U29 | Open | `public/logo.svg` and `public/facturation.svg` are unchanged since August 2025. Waiting for 13.5. |

New findings:

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| N6 | CLAUDE.md still says React 18, but `react` and `react-dom` are `^19` since step 7.2. | `CLAUDE.md:17` | L | S |
| N7 | The `seances.by_date` index has no user prefix and no caller. Every write still maintains it. | `convex/schema.ts:22` | L | S, it only removes an index |
| N8 | `monthly_seance_by_patient_id` takes `month` and `year` as optional and falls back to the server's UTC clock. Its only caller always passes both. | `convex/seance.ts:244-256` | L | S |
| N9 | `.env.local` still defines `BLOB_READ_WRITE_TOKEN`, which nothing reads since `@vercel/blob` was removed (D7). | `.env.local` | L | S |

Manual smoke test with two Clerk accounts: Pass. Clerk's bot protection (Cloudflare Turnstile) blocks the `/sign-up` form in a headless browser, so the two test users ("Audit A" and "Audit B", `+clerk_test` addresses) were created through Clerk's Backend API on the dev instance, then signed in through `/sign-in`.

- Account A, step by step:
  - New account: the profile banner shows on Facturation. Saving the profile shows inline errors, then "Profil enregistré", and the banner goes away.
  - Patient form: a blank last name and an invalid email are refused under the fields, and Escape keeps the draft.
  - Patient page: "Annuler" restores the stored values.
  - Agenda: "Nouvelle séance" proposes the next quarter hour. Recurrence without a frequency is refused, and an overlapping slot is detected.
  - Notes: a note saved from the agenda shows on the patient page with its HTML escaped.
  - Billing: "Payé" gives consistent cards, and the total is right (237 € = 40 + 160 + 37).
  - Invoice: the preview and the PDF (0.9 s, with its progress label) carry A's identity.
  - Sending: both send paths show the recipient before sending. They were cancelled, so no email was sent.
  - Deleting: patient, note and séance deletes all ask first.
- Account B, with A's ids:
  - B sees none of A's data. `/patients/<A id>`, `/facturation/<A id>` and a malformed id show "Patient introuvable", and an unknown URL shows the French 404 page.
  - 21 direct Convex calls on A's ids (read, update, delete, bill, split, move, add a note, a migration) are all refused or return nothing, and A's data is unchanged afterwards.
  - `/api/generate-invoice` and `/api/send` answer 409 without a profile and 400 for a malformed body. With a profile, `/api/send` answers 404 for A's patient.
  - B can book the same slot as A, and B's invoice carries B's identity.
- Not run: a real email send, which would mail an outside address.

New UX findings (`ux-audit` of 2026-12-14; the audit's own severity is in the report):

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| U30 | The séance modal (with "Récurrence ?" ticked) is 748 px tall, centred, with no max height and no scroll. At 1366x657 its title and "Enregistrer" are off-screen; at 375x667 both buttons are. | `components/ui/dialog.tsx:41` | M | S |
| U31 | The "Bilan" label in an agenda block has a 4.27:1 contrast (axe serious). | `_components/seance.tsx:61` | L | S |
| U32 | Recharts puts an unnamed `role="img"` on each sector of the billing ring (axe serious) once a month has a paid séance. | `facturation/page.tsx:210-230` | L | S |
| U33 | Search ignores accents but not apostrophes: "obrien" and "ndiaye" find nothing, in the patients list and in the séance picker. | `convex/lib/search.ts:9-15` | M | S |
| U34 | Below 1024 px there is no way to reach "Paramètres" once the profile exists. | `_components/mobile-nav.tsx` | M | S |
| U35 | The billing cards show "0 € encaissés", 0 and 0 % for about 2 s while the month loads. | `facturation/page.tsx` | M | S |
| U36 | The invoice has no number and no professional identifiers (SIRET, ADELI/RPPS, address). | `generate-invoice/invoice-template.ts`, `convex/schema.ts` | M | M, needs a decision and new fields |
| U37 | The séance delete dialog names neither the patient nor the date, and its button is a neutral "Confirmer". | `_components/seance-actions.tsx:173` | L | S |
| U38 | `maxLength={60}` silently cuts longer names and emails. | `components/patient-form.tsx:80,97,115` | L | S |
| U39 | `DateSelect` offers 31 days in every month and silently turns 29 February 2001 into the 28th. | `components/date-select.tsx:29,80` | L | S |
| U40 | The agenda always opens at 08:00, so a séance after about 16:30 is below the fold, even right after booking it. | `_components/agenda.tsx` | L | S |
| U41 | Copy: "Ajouter une séance ?" as a title, "Séance ajoutée!" and "Nombre de séances:" without the French space, English placeholders "John", "Doe", and "Sauvegarder" next to "Enregistrer". | see the report | L | S |
| U42 | The séance picker shows "Nom Prénom" while the patients list shows "Prénom Nom". | `modals/seance-create-modal.tsx:273` | L | S |
| U43 | "Dernier rdv." counts a séance later today that has not happened yet. | `convex/patientList.ts:67` | L | S |

Phases 14 to 17 fix these findings and N6 to N9.

Tooling notes: the Playwright MCP server looks for Google Chrome at `/opt/google/chrome/chrome`, which is not installed. Both runs drove Puppeteer's Chrome 139 over the DevTools protocol instead. The seeded data (500 patients and the test séances) stays in the "Audit A" account of the dev instance.

### 2.10 Re-audit after phases 14 to 17 (main at `7d31183`)

Status of every earlier finding:

| IDs | Status | Evidence |
|---|---|---|
| S1 to S13 | Fixed, no regression | Every public query and mutation in `convex/` calls `requireUserId`, including the new `invoices.issue` and `patientList.list`. Every migration is internal. The three `app/api/` routes call `auth()` and log only error names. |
| B1 to B10 | Fixed, no regression | No `toISOString()` call remains in the app code. Billing totals were checked in the browser (237 € for 3 séances). |
| T1 to T11 | Fixed, no regression | Every public function has a `returns` validator. The strict `tsconfig` options are still on. React and its types are 19. |
| P1 to P8 | Fixed, no regression | The new `invoices` table has `userId`-prefixed indexes. Removing `seances.by_date` left every query on a `userId` index. |
| D1 to D9 | Fixed, no regression | There is still one `Triggers` instance, and no dead file came back. |
| N1 to N5 | Fixed | Lint and `tsc` are clean, with `.claude/**` ignored. `npm ls` exits 0. |
| N6 | Fixed | `CLAUDE.md:17` says React 19 (17.1). |
| N7 | Fixed | `seances` has no `by_date` index (17.2), and the push succeeded. |
| N8 | Fixed | `monthly_seance_by_patient_id` requires `month` and `year`, and has no `new Date()` fallback (17.3). The invoice page lists the month's séances. |
| N9 | Open | `.env.local` still defines `BLOB_READ_WRITE_TOKEN` (step 17.4 is manual). Vercel's environment variables were not checked. |
| U1 to U28 | Fixed | Checked in the code. U1, U3, U16, U19 and U24 were walked again in the browser. |
| U29 | Open | Still waiting for 13.5. |
| U30 to U35, U37 to U43 | Fixed | Each one was walked in the browser. The proof is in the report's "Status of the 2026-12-14 findings" table. U41 has five leftover strings, tracked as U48. |
| U36 | Fixed | See the smoke test below. |

Manual smoke test with two Clerk accounts: Pass. The sessions of "Audit A" and "Audit B" from the earlier run were still valid.

- Account A:
  - Profile: a 13-digit SIRET and an 8-digit ADELI are refused under their fields, and nothing is stored. Valid identifiers save. They print on the invoice when set (with the address escaped), and they disappear once cleared.
  - Invoice: the preview prints "Aperçu : numéro attribué au téléchargement ou à l'envoi". The first download prints "Facture n° 2026-0001". A second download, after a reload, prints the same number, and the next patient's invoice prints 2026-0002.
  - Booking, notes and billing: booking from a slot and with the keyboard, a note round trip, and the "payé" switch round trip all work.
  - Patients: creating and deleting a patient works, and so do apostrophe search and the "Dernier rdv." timing.
- Account B:
  - Numbering: B's first invoice is "Facture n° 2026-0001", and it carries only B's identity.
  - Cross-account: 25 direct Convex calls on A's ids are all refused or return nothing, including `invoices.issue` and `patientList.list`. So are 3 API calls: `/api/generate-invoice` with `issue: true` and `/api/send` answer 404, and a non-boolean `issue` answers 400.
  - Pages: A's patient and billing pages and a malformed id show "Patient introuvable", and an unknown URL shows the French 404.
- Not run: a real email send.

New UX findings (`ux-audit` of 2026-12-14, after phase 17; the audit's own severity is in the report):

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| U44 | Several controls in the séance dialog have no accessible name (axe critical): the type, duration and frequency selects, the "Récurrence ?" checkbox and the "Nombre de séances" input. Their labels are not tied to them: `htmlFor="type"` matches no id and is reused, and two labels have no `htmlFor`. Clicking "Récurrence ?" does not tick the box. The split dialog's "Durée à reporter" select has the same problem. | `components/modals/seance-create-modal.tsx:295-376`, `components/modals/split-seance-modal.tsx:87-89` | M | S |
| U45 | `text-success` on `bg-success-soft` is 4.29:1 (axe serious): the "Terminé" option of the status submenu, the "Terminé" patient badge and the green billing badge. `--success` at 30% lightness gives 5.24:1. | `app/globals.css:46` | L | S |
| U46 | While a row menu or a séance menu is open, Radix sets `aria-hidden` on `<main>` and on the sidebar, which still hold focusable buttons (axe serious, `aria-hidden-focus`). | `_components/seance-actions.tsx:118`, `components/patient-actions.tsx:58` | L | S |
| U47 | On another week, "Nouvelle séance" proposes today's date. After saving, the agenda stays on the week shown, so the new séance is not on screen. A Bilan meant for next week was booked today, at a time already past. | `_components/agenda.tsx:43-50,216-218,258` | M | S |
| U48 | Five toasts still lack the French space before "!": "Patient supprimé!", "Aucune séance sélectionnée!" (×2), "Veuillez générer la facture pour pouvoir la télécharger!" and "Email envoyé avec succès!". | `components/patient-actions.tsx:53`, `facturation/[patientId]/page.tsx:179,253,287,322` | L | S |
| U49 | `NoPatientsFound` raises a warning toast on top of its own empty state. Right after deleting the only search result, two toasts show at once. | `_components/no-patients-found.tsx:8-10` | L | S |
| U50 | A week that spans two years is headed "Décembre - janvier 2027". | `_components/agenda.tsx` (`formatWeekHeader`) | L | S |

The earlier runs ran axe only on the routes. This run also ran it with each dialog and menu open, which found U44 to U46.

### 2.11 `ux-audit` after phase 18 (main at `eeaaa40`)

U44 to U50 are fixed (see the report's "Phase 18 checks"). New UX findings (the audit's own severity is in the report):

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| U51 | The day, month and year lists of the date picker fail axe "serious" `scrollable-region-focusable` wherever they open (new, move and split séance dialogs, new patient dialog, patient page in edit mode). On the patient page they also raise `aria-hidden-focus`: Radix Select hides `<main>`, and it has no `modal` prop. | `components/date-select.tsx:113-149` | L | M |
| U52 | The time picker dialog has no accessible name (axe serious `aria-dialog-name`): `<DialogTitle hidden/>` is removed from the accessibility tree. | `components/time-picker.tsx:41` | L | S |
| U53 | The patient picker popover in "Nouvelle séance" (`role="dialog"`) has no accessible name (axe serious `aria-dialog-name`). | `components/modals/seance-create-modal.tsx:254` | L | S |
| U54 | Closing the note dialog opened from the séance menu leaves the menu open and puts focus on `<body>`. The note dialog is rendered inside the menu content and has no trigger, and since 18.3 the menu no longer traps focus. | `_components/seance-actions.tsx:141-147,193-201` | L | S |
| U55 | "Nouvelle séance" reserves an empty 144 px band under an unticked "Récurrence ?" (`min-h-36`). | `components/modals/seance-create-modal.tsx:350` | L | S |

This run also opened every list and picker inside the dialogs, which found U51 to U53. None of them comes from phase 18: the files were last changed in 11.4 and 15.8.

### 2.12 `ux-audit` after phase 19 (main at `a2aa1cc`)

U51 to U55 are fixed (see the report's "Phase 19 checks"). New UX findings (the audit's own severity is in the report):

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| U56 | The "Patient" list at the top of the billing page is a Radix Select. Open, it fails axe "serious" `scrollable-region-focusable` (its items have `tabindex="-1"`) and `aria-hidden-focus` (Radix Select hides `<main>`, which still holds the page's buttons), the same two rules as U51. At 375 px it spans x = 10 to 652, so 277 px are off-screen. | `app/(dashboard)/facturation/[patientId]/page.tsx:361-377` | M | S |
| U57 | Since 19.3 the date lists show the browser's own chevron, while the Radix selects right above them in the same form show the 50 % lucide `ChevronDown`. | `components/date-select.tsx:53,112-150` | L | S |
| U58 | The billing page's patient list is in creation order (the `by_user` index order of `patients.get`). With 503 patients, a surname can only be found by scrolling, and type-ahead jumps by first name. | `app/(dashboard)/facturation/[patientId]/page.tsx:70,371-376` | M | S |
| U59 | After Escape in "Déplacer la séance", "Séance écourtée ?" or "Supprimer" opened from the séance menu, the menu stays open and focus is on its item. Since 19.4, the note dialog closes the menu and returns focus to the séance block. The three alert dialogs are still rendered inside `DropdownMenuContent`, with their menu item as trigger. | `app/(dashboard)/_components/seance-actions.tsx:158-190`, `components/modals/update-modal.tsx`, `components/modals/split-seance-modal.tsx`, `components/modals/confirm-modal.tsx` | L | M |

The billing page's patient list was not opened by the earlier runs. U56 and U58 are not regressions: that code dates from before phase 18.

### 2.13 `ux-audit` after phase 20 (main at `501d90d`)

U56, U57 and U59 are fixed. U58 is fixed for the order, but typing on the closed list does not work (U62). New UX findings (the audit's own severity is in the report):

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| U60 | "Modifier la note" on the patient page opens a textarea with no accessible name (axe critical `label`). Focus falls to `<body>` when the editor opens and after "Annuler", and the séance date is hidden while editing. | `app/(dashboard)/patients/components/patient-notes.tsx:52-66` | M | S |
| U61 | Below 1024 px, the billing page gives the preview card its 480 px minimum and squeezes the left column, whose scrollbar is hidden. At 375x667, 35 px of its 629 px are visible: no séance and no button shows. "Télécharger le PDF" also overflows the column by 51 px. | `app/(dashboard)/facturation/[patientId]/page.tsx:355,360,415` | M | S |
| U62 | With the billing patient list focused but closed, the first letter typed changes the value and `router.push` runs at once: "Martin" opens "Michel Inès", and the séance selection is lost. End, Home, PageDown and ArrowRight do the same. Only ArrowUp and ArrowDown are guarded. Seen in Chrome on Linux. | `app/(dashboard)/facturation/[patientId]/page.tsx:375-386` | M | S |
| U63 | In the patient row menu, Escape in "Ajouter une séance" or "Supprimer" leaves the menu open. Same cause as U59; 20.4 left this menu unchanged on purpose. | `components/patient-actions.tsx:69-78,131-143` | L | M |
| U64 | Closing "Voir la note" in the patient list puts focus on `<body>`: this `NoteModal` gets no `returnFocusRef`. | `app/(dashboard)/_components/last-seance.tsx:66-72,76-84` | L | S |
| U65 | Deleting a note is confirmed with "Confirmer" in the note dialog, and with a destructive "Supprimer" on the patient page. | `components/modals/note-modal.tsx:58-63` | L | S |

U60 and U61 are not regressions of phase 20. The note editor did not change, and the phase 19 screenshot of the billing page at 375 px shows the same collapse.

### 2.14 Visual, brand and design-system audits after phase 21 (main at `57d940a`)

The three documents overlap. Each row below is one problem, under the ID of the document that describes it best; the other IDs are listed so they can be closed together. The details, evidence and measurements are in the source documents.

| # | Finding | Also | Where | Impact | Effort |
|---|---|---|---|---|---|
| T1 | `Input` and `Textarea` show no focus at all: `focus-visible:outline-none` beats the global outline and nothing replaces it (measured). | | `components/ui/input.tsx:11`, `textarea.tsx:12` | M | S |
| T3 | Fields with `aria-invalid="true"` look the same as valid ones (measured); only the red line below says which field is wrong. | | `input.tsx`, `textarea.tsx`, `select.tsx:22`, `native-select.tsx:28` | M | S |
| T2 | Five focus styles: global outline, 2 px ring with offset, 1 px ring on `:focus` (also on click), nothing. | | `select.tsx`, `native-select.tsx`, `checkbox.tsx`, `switch.tsx`, `dialog.tsx:47` | L | S |
| V2 | At 375 px the séance menu opens 142 px off the left edge of the screen; its labels cannot be read. | | `_components/seance.tsx:21`, `seance-actions.tsx:129` | M | S |
| V1 | `note.svg` is an 8 MB PNG in an SVG wrapper, shown at 96 px: 6 MB downloaded the first time an empty state shows. Off-brand 3D illustration. | B3 | `public/note.svg`, `empty-patients.tsx:7`, `no-patients-found.tsx:7` | M | S |
| V4 | The billing chart counts a séance that is billed and paid twice (code reading; the test data had none), and has no legend. Empty month: blank card. | T17 | `facturation/page.tsx:110,115,200-265` | H | M |
| V5 | KPI cards contradict each other: « 100 % » with 0 séance billed, « 298 € encaissés » next to a 476 € total. | | `facturation/page.tsx:150-197`, `lib/billing.ts:55` | M | S |
| V3 | Agenda on a phone: 16 px slots (under the 24 px web minimum), header on three lines, 7 hours visible. | | `_components/agenda.tsx:245-283`, `day.tsx:31` | M | M |
| T15 | Four badge implementations, the same colour for different statuses on one row, badges that wrap, a pill at 4.39:1. | V6, V7, B16, B19 | `patient-status.tsx`, `seance-status.tsx`, `patient-seances.tsx:25`, `seance-table.tsx:44` | M | M |
| V8 | At 375 px the patient table hides status, billing and actions to the right, with no hint. | | `_components/patients-list.tsx:83-88,100,104` | M | S |
| T12 | The patient page shows its data as disabled fields at 50 % opacity (3.09:1). | V9 | `components/patient-form.tsx:81-145`, `patients/[patientId]/page.tsx:28` | M | S |
| T4 | Field borders and the off switch track are at 1.54:1, under the 3:1 of WCAG 1.4.11. Needs a visual decision. | B19, T13 | `app/globals.css:52` | L | S |
| V11 | The loading state of every route is a spinner in `text-gray-200` on cream: only « Chargement… » is visible. | T6, B18 | `components/auth/loading.tsx:30` | L | S |
| V10 | The home page says nothing about the day: three cards that repeat the navigation, with screenshots of the old interface in English. | B3 | `app/(dashboard)/page.tsx` | M | M |
| V12 | Offline, the patient list stays on its skeletons with no message. | | `app/(dashboard)/layout.tsx` | L | M |
| V13 | At 375 px « Mois actuel » overflows its card by 63 px. | | `facturation/components/seance-table.tsx:127` | L | S |
| V14 | Séances of 30 min are unreadable in the week view; the type is in 10 px. | B17 | `_components/seance.tsx:47-66` | L | S |
| T14 | Dialog buttons differ: « Annuler » as a link or a secondary button, « Enregistrer » secondary in the note dialog, `w-32` in the séance dialog, a 16x16 close cross. | V15 | `patient-create-modal.tsx:65`, `note-modal.tsx:84-91`, `seance-create-modal.tsx:402`, `dialog.tsx:47` | L | S |
| T5 | The gold text colour is hard-coded in 4 places, because the palette has no text colour on gold. | B18 | `patient-status.tsx:22`, `seance-status.tsx:54`, `patient-actions.tsx:130`, `practitioner-profile-banner.tsx:18` | L | S |
| T6 to T10 | Colours outside the tokens (`bg-white`, `text-white`, `dark:`), black 80 % dialog overlay, three dead or broken shadows and Tailwind default shadows, `rounded-xl` outside the `--radius` scale, `backgroundLight` alias, unused `confirm` button variant. | | `tailwind.config.ts`, `app/globals.css`, `components/ui/*` | L | S |
| T11 | `Textarea` has no border, an inset grey shadow, `rounded-2xl` and a 240 px minimum height that every caller overrides. | | `components/ui/textarea.tsx:12` | L | S |
| B4 to B15 | Interface wording and icons: « Paiement direct » and « Règlement direct » for one setting, « écourtée » and « scindée », email, mail and e-mail, 17 toasts with « ! », errors ending in « … », one agreement mistake, a « $ » receipt icon, a « plus » icon on « Modifier ». | | see `docs/brand-guidelines.md` §10 | L | S |
| V16 | Sign-in: Clerk's default look, app name « pollorga » in lower case. | B2 | `providers/convex-client-provider.tsx:19`, Clerk dashboard | L | S |
| T16 | The invoice uses violet, green and orange blocks, Segoe UI, emojis and English-style punctuation. | B20 to B25 | `app/api/generate-invoice/invoice-styles.ts`, `invoice-template.ts` | M | M |
| T16 | The patient email has a violet gradient header, four emojis, a fake « Répondre à cet email » button and is signed « Votre praticien ». | B26 to B32 | `app/api/send/email-template.tsx`, `route.ts:123` | M | S |
| B1 | Placeholder « Logoipsum » logo, and a palette taken from it. Same as U29. | | `public/logo.svg` | L | M |

Not kept as separate rows: V6, V7, V9, V11, V14, V15 and V16 merged as listed; T13 (hover on fields) folded into T4; T17 (gold on a light track) needs no change once V4 adds a legend; « secondary » and « accent » sharing one value is documented, not a defect. Not kept for this persona: the `banner-design` and `slides` prompts (9 and 10), and a card layout for the patient list (hiding two columns is enough, see 22.3).

To investigate, not planned: in the billing séance list, 14/12 at 17:00 is listed before 14/12 at 08:00 (`seance-table.tsx`, around the split séances grouping). Not a visual issue, and not reproduced on purpose. Explained on 2026-12-18: the query returns same-day séances in creation order (U71, step 27.5).

Status on 2026-12-18 (1.7): every row above is fixed, except V8, which is only partly fixed (U67).

### 2.15 `ux-audit` after phases 22 to 26 (main at `4b881b7`)

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| U66 | On `/facturation` at 375 px, a month without séances leaves a sideways-scrolling table whose only row is a sentence: axe serious `scrollable-region-focusable`. Same sentence four times on the page. | `app/(dashboard)/facturation/page.tsx:303-320` | M | S |
| U67 | V8 partly fixed: at 375 px the patient table still needs 473 px in a 294 px box; « Facturation » and « Actions » are off-screen on every row. | `_components/patients-list.tsx:84,101-103`, `components/ui/table.tsx:76,91` | M | S |
| U68 | The séance date lists run from 1970 to two years ahead, and the success toast says only « Séance ajoutée »: a séance booked on the wrong year shows nowhere and nothing says when it landed. | `components/seance-slot-fields.tsx:39-43`, `components/modals/seance-create-modal.tsx:208` | M | S |
| U69 | « Ajouter une séance » from a patient row hides the patient picker and does not name the patient. | `components/patient-actions.tsx:156` | M | S |
| U70 | Typing in the patient search while offline: `router.replace` fails and Next falls back to a full navigation, so Chrome's « No internet » page replaces the app. | `app/(dashboard)/_components/search-input.tsx:34` | L | S |
| U71 | Same-day séances of the billing page are in creation order (14/12 17:00 before 08:00). | `convex/seance.ts:273` | L | S |
| U72 | At 375 px the practitioner profile banner shrinks its sentence to about 90 px (six lines) beside the link. | `facturation/components/practitioner-profile-banner.tsx:21` | L | S |

Not kept: 364 slot buttons as tab stops on the week view, and Clerk's English « Open user menu » label (generic for this persona, self-critique).

### 2.16 RGPD and CNIL compliance of patient data (issue #80, 2026-12-18, `main` at `4e3b109`)

Issue #80 lists the CNIL obligations for health data. Patients (name, email, date of birth), séances and above all the free-text séance notes are health data. This section compares the issue with the code; it is a technical gap analysis, not legal advice. The documents of phase 28 are to be validated by a lawyer or a DPO.

Already in place, to keep: per-account isolation (`requireUserId` and `getOwned` in `convex/lib/auth.ts` on every public function, migrations as `internalMutation`); `app/api/*` routes check `auth()`, validate their inputs and log only `error.name`; PDFs are not stored and `invoices` holds only ids and numbers; deleting a patient deletes its séances and notes (`convex/lib/triggers.ts`); test data is synthetic (« Audit A », « Audit B » on the dev instance).

| # | Requirement (#80) | Gap | Where | Impact | Effort |
|---|---|---|---|---|---|
| G1 | HDS hosting in the EEA, no extraterritorial law | Convex Cloud, Vercel, Clerk and Resend are American companies; none is known to be HDS certified (to verify on the official list) | infrastructure | H | L |
| G2 | Strong authentication (MFA) | MFA is not enforced | Clerk dashboard | H | S |
| G3 | Tamper-proof traceability | No access log: nothing records who viewed, changed or exported which record | `convex/` | H | M |
| G4 | Right of access and portability, reversibility | No patient export and no account export | `convex/`, patient page, Settings | H | M |
| G5 | Security, need to know | Séance notes are stored in plain text and readable by anyone with access to the Convex dashboard | `convex/notes.ts`, `convex/schema.ts:35-43` | H | M |
| G6 | Minimisation | `DoB` is required but only displayed, and absent from invoices | `convex/schema.ts:29`, `convex/patients.ts:54-58`, `components/patient-form.tsx` | M | S |
| G7 | Retention periods | No account deletion (the data stays when the Clerk account goes), no retention rule | `convex/`, Settings | M | M |
| G8 | Security measures | No HTTP security headers | `next.config.ts` | M | S |
| G9 | Security measures | The Clerk issuer is the hardcoded dev domain | `convex/auth.config.js:4` | M | S |
| G10 | Information, formalities, DPA, support access | No processing register, privacy policy, sub-processor list, patient notice, support access procedure or AIPD | `docs/` | H | M |
| G11 | Anonymised test environments | The rule "no production copy in dev or preview" is not written down | `CLAUDE.md` | M | S |

### 2.17 Visual audit after features F1 to F4.3 (main at `3760c17`)

Rows follow the report's ranking (impact, then effort). The report's « Élevé » and « Moyen » map to **M** here (visible bugs; none touches security, data or money), « Faible » to **L**; its XS and S map to **S**. Measurements and evidence for each ID are in the report.

| # | Finding | Where | Impact | Effort |
|---|---|---|---|---|
| A1 | The whole document scrolls, so the sidebar scrolls away on long pages: at the bottom of Settings it is at `top: -2113 px`, with no navigation on screen. Agenda and the patient page scroll in an inner container instead: two scroll models. | `app/(dashboard)/layout.tsx:14-26` | M | S |
| A2 | At 375 px the home page scrolls sideways when a patient has a long name: the grid track sizes on the `nowrap` name, the « Aujourd'hui » card is 437 px wide. | `_components/today-overview.tsx:34` | M | S |
| A3 | Billing by month at 375 and 768 px: the table needs 481 px in 294 (569 in 452); « Méthode » and « Total » are off-screen, « Partiellement payé » is cut. At 1440 px « Paiement direct » wraps and makes one row taller. | `facturation/page.tsx:322-395` | M | S |
| A4 | Settings, tariffs at 375 px: the table needs 469 px in 244; the eight « Modifier » and « Archiver » buttons are off-screen. | `settings/components/tariffs-settings.tsx:123-150`, `settings/page.tsx:288` | M | S |
| A5 | The bottom bar has six items; « Paramètres », a top-level link on desktop, is only reachable through the Clerk avatar (28x28 px, no visible label, accessible name « Open user menu »). The avatar appears late and shifts every label. | `_components/mobile-nav.tsx:20-48`, `_components/user-menu.tsx:8-14` | M | S |
| A6 | The agenda opens one hour before now: at 13:40 the day's séances of 08:30, 09:30 and 11:00 are above the visible area, and a 09:30 séance shows as a strip cut by the sticky header. Nothing says there is more above. | `_components/agenda.tsx:216-232` | M | M |
| A7 | At 768 px the agenda shows seven 45 px columns: blocks read « C… 09:00 ». | `_components/agenda.tsx:34,159-161` | M | S |
| A8 | Each page places its title and margins differently: home `max-w-6xl` and 30 px title (x 304), agenda title 5 px lower and no `PageHeader`, patient page title inside a card (y 121), billing for one patient titled « Séances à facturer » without the patient; side padding 16 px on Patients and 32 px elsewhere at 375 px; no page but home limits its width. Phone toolbars stack controls of uneven widths (A21). | `app/(dashboard)/page.tsx:35-42`, `agenda/page.tsx:5`, `agenda.tsx:279-285`, `patients/page.tsx:6`, `patients/[patientId]/page.tsx:144-160`, `facturation/page.tsx:144`, `rapports/page.tsx:64`, `settings/page.tsx:248` | M | S |
| A9 | Two segmented controls: Patients (links, navy active, 14 px, `p-1`) and Billing (buttons, cream active, 12 px, 32 px high beside a 40 px month navigator). Switching to « Impayés » removes the month navigator and moves the toggle 243 px right. | `patients/components/patients-view.tsx:25-42`, `facturation/page.tsx:149-175` | M | S |
| A10 | Patient list at 768 px: e-mail wraps on two or three lines, two headers on two lines; rows double in height. | `_components/patients-list.tsx:84-86,100-104` | M | S |
| A11 | Loading: every page shows a centred « Chargement… » spinner with no title, then the whole page at once. The page skeletons are never seen, because `AuthLoading` hides them and the data comes with the auth. | `_components/auth-content.tsx:15-24`, `components/auth/loading.tsx` | M | M |
| A12 | Four empty-state treatments: dashed full-height card with illustration (patients), the same without illustration (waitlist), a one-line card (unpaid), grey text in each card (billing, reports). An empty month repeats its sentence three times (A23); an empty year shows twelve rows at 0 €. | `empty-patients.tsx`, `patients/components/waitlist-list.tsx:37`, `facturation/components/unpaid-list.tsx`, `facturation/page.tsx`, `rapports/page.tsx` | M | M |
| A13 | Dialogs close three ways: link « Annuler » (séance, patient, note), outline « Annuler » (`AlertDialogCancel`: deletion, split), link « Fermer » (payment). At 375 px the patient dialog title is left-aligned (no `DialogHeader`), the others centred. | `components/ui/alert-dialog.tsx:113-126`, `components/modals/patient-create-modal.tsx` | M | S |
| A14 | Patient page at 375 px: 32 px page padding plus 32 px card padding (247 px of text width), and the inner scroller overflows by 2 px with a visible sideways scrollbar. | `patients/[patientId]/page.tsx:144,154` | M | S |
| A15 | Billing for one patient: the first action, « Prévisualiser », is `secondary` while the disabled « Envoyer » is the heaviest block; rows are selected by clicking (no checkbox) under a « Tout sélectionner » checkbox, and look like the static rows of the patient page; the patient reads « N'Diaye Chloé » here, « Chloé N'Diaye » elsewhere. | `facturation/[patientId]/page.tsx:401-545`, `facturation/components/seance-table.tsx:41-75` | M | S |
| A16 | Billing ring: « À facturer » (18 of 20) is drawn in the track colour, so the ring looks empty. | `facturation/page.tsx:31-51` | L | S |
| A17 | Settings: four cards at `max-w-xl` then Tariffs at `max-w-4xl` (ragged right edge); the profile card has no title; labels at 12 and 14 px; example placeholders (« Prénom Nom », « Psychomotricien », and « Jeanne », « Dupont » in the patient dialog) read as values; native `datalist` triangle beside lucide chevrons; day, month and year lists wrap on two rows. | `settings/page.tsx:253-293`, `settings/components/*`, `components/date-select.tsx:118-140` | M | S |
| A18 | Section titles at three sizes: `h2` 16 px (home), `h2` 18 px (settings, patient page), 14 px `CardTitle` that is not a heading (billing and reports chart cards); « Envoyer un e-mail personnalisé » at weight 400. | `components/ui/card.tsx:32-42`, pages listed | L | S |
| A19 | At 375 px the séance menu runs over the bottom bar; « Supprimer » touches it. | `_components/seance-actions.tsx:180`, `components/patient-actions.tsx:72` | M | S |
| A20 | Patient row menu: « Statut du suivi » has a 4 px `Dot` icon where the other items have 16 px icons. | `components/patient-actions.tsx:93` | L | S |
| A21 | Phone toolbars stack controls of uneven widths (145 then 232 px on Billing, 162 then 278 px on Reports). | `components/layout/page-header.tsx:15` | L | S |
| A22 | Suivi is a gold dot on home and in lists, a navy block with a gold edge in the agenda; 45 min blocks have tight line spacing, 60 and 90 min blocks loose. | `_components/seance.tsx`, `today-overview.tsx:71-76`, `seance-table.tsx:54`, `patient-seances.tsx` | L | S |
| A23 | Empty billing month: « Aucune séance ce mois-ci » three times (rest of U66). | `facturation/page.tsx:220-252,312-317` | L | S |
| A24 | Reports: payment methods show three 0 % bars; cards of one row have different heights (same on the billing chart card). | `rapports/components/method-split.tsx`, `rapports/page.tsx:144-160` | L | S |
| A25 | « Introuvable » pages are a centred dashed card without header; `error.tsx` has a header and a full-width dashed card. | `components/not-found-state.tsx:14-15`, `app/(dashboard)/error.tsx:25-32` | L | S |

Not kept as separate steps: A21 is fixed with A8 (35.3), A23 with A12 (36.2), the empty part of A24 with A12 (36.2). Not findings: invalid query parameters (`?date=zzz`, `?month=99-9999`) fall back to the current week or month without a message, which is correct; the agenda's 16 px slots at 1440 px meet the WCAG 2.5.8 spacing exception.

Status since 2.15: U67 fixed; U66 partly fixed (A23).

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

### Phase 10: UX, data safety and trust

These steps fix the UX audit's top 5 and its quick wins (see 2.8). They are independent, except that steps touching the same page must be merged one after the other: 10.3 and 10.7 (`facturation/[patientId]/page.tsx`), and 10.4, 10.5 and 10.7 (`facturation/page.tsx`). None of them changes the schema.

1. **Make "Annuler" restore the stored values.** In `patients/[patientId]/page.tsx`, move the body of the effect that fills the form (`:26-35`) into a `resetForm()` function. Call it from the effect, and from the "Annuler" `onClick` before `setDisabled(true)`. Fixes U1. Check by hand: change the first name, click "Annuler", and the field shows the stored value; "Modifier" then "Enregistrer" changes nothing.
2. **Make deletions explicit.**
   - Add `confirmLabel` and `destructive` props to `ConfirmModal`. The defaults keep today's "Confirmer" and button style.
   - Wrap the note trash button in `patient-notes.tsx` in a `ConfirmModal` ("Supprimer la note", "La note sera définitivement supprimée. Continuer ?"), the way `note-modal.tsx` does, and show `toast.success("Note supprimée")`.
   - In `patient-actions.tsx`, title the patient dialog `Supprimer ${firstName} ${lastName} ?`, use a destructive "Supprimer" button, and suggest the "Terminé" status in the description.
   - Fixes U2 and U16. Check by hand: a note and a patient are deleted only after the confirmation, and "Annuler" keeps them.
3. **Show the recipient before sending, and show PDF progress.**
   - Wrap "Envoyer avec ce message" in the same `ConfirmModal` as "Envoyer par email".
   - Change both descriptions to `` `La facture sera envoyée à ${patient.email}. Continuer ?` ``.
   - Add an `isDownloading` state around `getPdf`: disable the button and label it "Génération du PDF…" meanwhile.
   - Fixes U3 and U17. Check by hand, sending only to a patient whose email is the tester's own: both send paths ask first and show the address; the download button shows its progress state.
4. **Make the billing figures agree.**
   - In `facturation/page.tsx`, hide the paid card only when `stats.paid === 0 && stats.billed === 0`.
   - In `computeBillingStats`, compute `paymentProgress` over `Math.max(billed, paid)`.
   - In `get_monthly_billing`, count direct-payment séances in "encaissés" only up to today. The client passes `today` (`YYYY-MM-DD`, from the `lib/utils` helpers) as an argument; the query must not use `new Date()` for this, because Convex runs in UTC.
   - Fix the plural ("1 séance") and format percentages with `toLocaleString("fr-FR", { maximumFractionDigits: 1 })`.
   - Fixes U4. Check by hand: the report's reproduction (one unbilled séance, then "Payé") gives consistent cards, and a direct-payment patient's future séances are not counted as received.
5. **Handle empty and long billing pages.** Delete the skeleton block in `seance-table.tsx`. When a month has no séance, show "Aucune séance ce mois-ci." in the invoice table and in the billing overview table. Add `self-start` to the chart card in `facturation/page.tsx`. Fixes U18. Check by hand: an empty month, a month with one séance, and a month with 50+ patients, where the chart stays at the top.
6. **Validate forms where the user types.**
   - Add `type="email"` to the email input.
   - In `convex/patients.ts` `create` and `update`, throw a `ConvexError` when the email does not match `^[^\s@]+@[^\s@]+\.[^\s@]+$` or the trimmed last name is empty.
   - In the patient and séance modals, keep an error state and show it under the field (`text-xs text-destructive`), in addition to the toast.
   - Refuse "Récurrence ?" without a frequency, with an inline error.
   - Make `onClose` in `store/use-patient-modal.ts` only close; reset on open (as now) and after a successful save.
   - Fixes U14, U15 and U24. Check by hand: "pas-un-email" and a blank last name are refused with a message under the field; Escape then reopen keeps the draft.
7. **Give every control a name and enough contrast.**
   - Add `aria-label` "Jour", "Mois" and "Année" to the `DateSelect` triggers, and "Patient" to the patient trigger in `facturation/[patientId]/page.tsx`.
   - Add `id="directPayment"` to the checkbox, plus a hint "Le patient règle à chaque séance, pas de facture mensuelle".
   - Rename the "Bihebdomadaire" label to "Toutes les 2 semaines". The stored value does not change.
   - Change the gray badge in `seance-status.tsx` to `text-foreground/80 bg-muted`.
   - Name the billing progress bar (`aria-label`) and the chart (`role="img"` and `aria-label` on its container).
   - Translate the dialog's `sr-only` "Close" to "Fermer" in `components/ui/dialog.tsx`.
   - Fixes U12 and U13, and the axe-core critical violations outside `/agenda`. Check by hand: axe-core reports no critical or serious violation on `/`, `/patients`, `/patients/:id`, `/facturation` and `/facturation/:id`.
8. **Open the keyboard paths.** Render each time in `time-picker.tsx` as a `<button type="button">`, keeping the click handler. In `patient-actions.tsx`, wrap "Ajouter une séance" and "Supprimer" in `DropdownMenuItem onSelect={(e) => e.preventDefault()}`, as `seance-actions.tsx` does. Fixes U10 and U11. Check by hand, keyboard only: move a séance to another time, and open "Ajouter une séance" from the patient list.
9. **Use one date format and fix small labels.**
   - Show dates as `parseLocalDate(date).toLocaleDateString("fr-FR")`, or the existing `lib/utils` formatter, in the notes, the invoice table and "Dernier rdv.".
   - In `DateSelect`, widen the day trigger to `w-20` and capitalise the selected month.
   - Give the duration select `<SelectValue placeholder="Sélectionner une durée" />`.
   - Fixes U22 and U23. Check by hand: the three places show the same format, and the invoice PDF too.

### Phase 11: UX, navigation and booking

These steps are structural. 11.1 comes before 11.2, and 11.3 after 11.2, because both edit `agenda.tsx`. Do 11.3 after 10.8: booking from the keyboard needs the accessible time picker. 11.4, 11.5 and 11.6 are independent.

1. **Navigation and logout on every screen.**
   - Move `<UserButton showName />` into `org-sidebar.tsx` under `<UserMenu />`, and remove it from the Patients header.
   - Below `lg`, show a fixed bottom bar (`lg:hidden fixed inset-x-0 bottom-0 flex justify-around border-t bg-card`) with the four links, and pad the bottom of the content so the bar hides nothing.
   - Fixes U8, the navigation half of U7, and the sideways scroll of `/patients` at 768 px. Check by hand at 375, 768 and 1280 px: every route can reach the others and log out, and nothing scrolls sideways.
2. **Show one day of the agenda on phones.** Below `md`, render only the selected day (`weekCalendar.slice(dayIndex, dayIndex + 1)`), with previous and next moving by one day. Keep the 9.1 column template, with `4rem` plus one column per shown day. Fixes the rest of U7. Check by hand: at 375 px the day and its séances are readable; at 1280 px the 9.1 checks still pass.
3. **Give booking a visible entry point.**
   - Add a "Nouvelle séance" button with the `CalendarPlus` icon next to "Aujourd'hui". It opens the séance modal on today's date and the next quarter-hour.
   - Render each slot trigger in `day.tsx` as a `<button type="button">` with an `aria-label` that gives the day and time, and drop the `aria-expanded` on a role-less element.
   - Fixes U9. Check by hand: axe-core reports no critical violation on `/agenda`; a séance can be booked with the button, with a click on a slot, and with the keyboard only.
4. **Make the patient picker searchable.**
   - Add the shadcn `command` and `popover` components, checking the shadcn docs first. This adds `cmdk` and brings back `@radix-ui/react-popover`, which 6.4 and 7.1 removed while it was unused.
   - Replace the patient `Select` in `seance-create-modal.tsx` with a combobox: patients sorted by `lastName.localeCompare(…, "fr")`, the `completed` status hidden, search on first and last name.
   - Fixes U20. Check by hand with 500 patients: typing "Garcia" finds the patient, accents are ignored, and editing an existing séance still shows its patient.
5. **Keep the view in the URL.** In the agenda's previous, next and today handlers, call `router.replace` with `?date=YYYY-MM-DD` instead of only changing local state. On Facturation, read and write `?month=YYYY-MM`. An invalid value falls back to today. Fixes U19. Check by hand: go back two weeks or two months, reload, and the same view returns; "Aujourd'hui" leaves no stale date.
6. **Show the app shell while auth loads.** In `convex-client-provider.tsx` and the dashboard layout, render the sidebar outside `<AuthLoading>` and `<Authenticated>`, and replace the splash text with "Chargement…" in the content area. Fixes U21. Check by hand: on a throttled network the sidebar shows first; a signed-out user still goes to Clerk's sign-in.

### Phase 12: Practitioner profile

Decided: each account is its own practitioner, so the identity on invoices and emails comes from a per-user profile, not from `lib/practitioner.ts` (U5). Do the steps in order. Step 12.1 changes the schema, so CLAUDE.md rule 5 applies.

1. **Add the `practitioners` table.**
   - Fields: `userId`, `name`, `profession`, `contactEmail`, with a `by_user` index.
   - Add `convex/practitioners.ts` with `get` (the caller's profile, or `null`) and `upsert`. Both use `requireUserId` and declare `returns` validators, as in 8.6.
   - A new table needs no backfill of existing documents. Add `convex/migratePractitioner.ts`, an `internalMutation` that takes a `userId` and creates that account's profile from the values now in `lib/practitioner.ts`. Run it on dev, then on prod, for the existing account, and record the result in the file header.
   - Check by hand: a second Clerk account reads `null`, and cannot read or change the first account's profile.
2. **Add the settings page.** Add `app/(dashboard)/settings/page.tsx` with the profile form, and restore the "Paramètres" link that B10 hid in `user-menu.tsx`. On Facturation, show a banner linking to it while the profile is missing. Check by hand: saving the form updates the profile, and the banner goes away.
3. **Use the profile on invoices and emails.**
   - In `generate-invoice` and `send`, read the profile with `fetchQuery(api.practitioners.get, {}, { token })`, as `send/route.ts` already does for the patient. Answer 409 "Profil praticien incomplet" when it is missing, and show that message on the invoice page.
   - The Resend `from` keeps the verified `facturation@pollorga.org` address, with the practitioner's name as display name. Put `contactEmail` in Resend's reply-to option; check the Resend docs for its exact name.
   - Use the profile in `invoice-template.ts` and `email-template.tsx`, and reduce `lib/practitioner.ts` to the sender address.
   - Do this step after 10.3, which changes the same send flow.
   - Fixes U5. Check by hand with two Clerk accounts: each one's invoice preview, PDF and email show its own practitioner, and a reply goes to its own address.
4. **Add sign-in and sign-up pages.** Add `app/sign-in/[[...sign-in]]/page.tsx` with `<SignIn />` and `app/sign-up/[[...sign-up]]/page.tsx` with `<SignUp />`, checking the Clerk docs for the current routing props. A new account without a profile sees the settings banner. Document any new `NEXT_PUBLIC_CLERK_*` variable in CLAUDE.md, without its value. Fixes U6. Check by hand: `/sign-in` and `/sign-up` render when signed out, and a new account can sign up, fill its profile and preview an invoice.

### Phase 13: UX polish

These steps are independent and can be done whenever there is time.

1. **Agenda blocks and print.** In `seance.tsx`, use the stacked layout from `heightInRems >= 3`. Add `print:hidden` to the sidebar and the bottom bar, and `print:overflow-visible print:h-auto` to the agenda scroller. Fixes U25. Check by hand: a 45-minute séance shows name, time and type on separate lines; the print preview shows the whole day without the sidebar.
2. **Patients list.** In `convex/patientList.ts`, sort by last name (or last séance) and also search the email. While the list loads, show 5 `Skeleton` rows. Fixes U26. Check by hand: searching a known email finds its patient.
3. **Patient page.** Add a back link to `/patients` and a list of the patient's past and next séances, read through the `by_user_patient_date` index. Fixes U27.
4. **French error pages.** Add `app/not-found.tsx` in French. Validate the route ids before querying, so a malformed id shows "Patient introuvable" instead of the error boundary, with no console error. Fixes U28.
5. **Real logo and illustrations.** Replace `public/logo.svg` and `public/facturation.svg`. Blocked until the assets exist. Fixes U29.

After the last step, run the audit again (section 1, then every ID from S1 to D9, from N1 to N5 and from U1 to U29), update the audit date at the top of this file, and run the full manual smoke test with two Clerk accounts. Then run the `ux-audit` skill again with the same persona (`.audit/personas/solo-practitioner.md`). Before that, add `.audit/config.yml` with the allowlist listed in the 2026-12-13 report, so the Clerk dev-key warnings do not fail the gate.

Done on 2026-12-14, after 13.4, with 13.5 still waiting for its assets. The results are in 1.1 and 2.9.

### Phase 14: Accessibility and layout gates

These three steps clear the hard gates of the 2026-12-14 `ux-audit` (see 2.9). They are independent and small. Do them first.

1. **Keep every dialog inside the screen.**
   - In `components/ui/dialog.tsx:41`, add `max-h-[calc(100dvh-2rem)] overflow-y-auto` to the `DialogContent` classes.
   - `components/ui/alert-dialog.tsx:39` uses the same centring, so add the same classes there.
   - Fixes U30. Check by hand: at 1366x657 and 375x667, open "Nouvelle séance" and tick "Récurrence ?". The title, the close button and "Enregistrer" can all be reached by scrolling inside the dialog, and nothing is cut off at the top. At 1440x900, the patient, note and move dialogs look as before.
2. **Contrast of the séance type label.** In `app/(dashboard)/_components/seance.tsx:61`, drop `opacity-80` from the type label. Fixes U31. Check by hand: on a week with a Bilan, axe-core on `/agenda` reports no `color-contrast` violation.
3. **Hide the ring chart's sectors from assistive technology.**
   - In `app/(dashboard)/facturation/page.tsx:210-230`, pass `shape={(props: SectorProps) => <Sector {...props} aria-hidden="true" />}` to each of the three `<RadialBar>`. Import `Sector` and `SectorProps` from `recharts`; in recharts 2.15, `RadialBar` accepts `shape`.
   - The container keeps its `role="img"` and its `aria-label` (U13).
   - Fixes U32. Check by hand: for a month with a paid séance, axe-core on `/facturation` reports no `svg-img-alt` violation at 1440 and at 375 px, and the ring still draws.

### Phase 15: Booking, search and billing feedback

These steps are independent, and none of them changes the schema. 15.1 changes `convex/lib/search.ts`, which both patient searches use. 15.8 and 15.9 both edit `components/patient-form.tsx`, so merge them one after the other.

1. **Find names that contain an apostrophe.** In `normalizeSearch` (`convex/lib/search.ts:9-15`), remove `'`, `’` and `` ` `` after the accents. The search text and the names both go through it, so "obrien" finds "O'Brien". Fixes U33. Check by hand: "ndiaye" and "n'diaye" find "N'Diaye" in `/patients` and in the séance modal's patient picker, and "lefevre" still finds "Lefèvre".
2. **"Paramètres" on phones.** In `app/(dashboard)/_components/mobile-nav.tsx`, give `<UserButton>` a child: `<UserButton.MenuItems><UserButton.Link label="Paramètres" labelIcon={<SettingsIcon className="size-4" />} href="/settings" /></UserButton.MenuItems>`. Check this API in the Clerk docs against the installed `@clerk/nextjs` version. Fixes U34. Check by hand: at 375 and 768 px, the avatar menu opens `/settings`.
3. **No false zero while billing loads.** In `app/(dashboard)/facturation/page.tsx`, while `monthlySeances === undefined`, render `Skeleton` (`components/ui/skeleton.tsx`) in place of each card's number, amount and percentage, and of the ring's centre. Fixes U35. Check by hand: on a throttled network the cards show skeletons, never "0 € encaissés", until the month loads.
4. **Name the séance before deleting it.**
   - Add a `patientName` prop to `SeanceActions` (`app/(dashboard)/_components/seance-actions.tsx`). `seance.tsx` already has the patient.
   - Give the delete `ConfirmModal` (`:173`) the header `` `Supprimer la séance de ${patientName} du ${formatDateToFrLocale(date)} à ${time} ?` ``, with `confirmLabel="Supprimer"` and `destructive`, as in `components/patient-actions.tsx`.
   - Fixes U37. Check by hand: the dialog names the patient, the date and the time, and its button is red.
5. **Open the agenda at the current hour.**
   - In `app/(dashboard)/_components/agenda.tsx`, keep a ref on the scroll container (`:195`).
   - When the week shown contains today, scroll it on mount to one hour before now. After a booking, scroll the new séance into view.
   - Use `behavior: "auto"` when `prefers-reduced-motion` is set.
   - Fixes U40. Check by hand: at 16:50 the 17:00 séance shows without scrolling, another week opens at 08:00, and the print preview still shows the whole day.
6. **One name order.** In `components/modals/seance-create-modal.tsx:273`, render `{patient.firstName} {patient.lastName}`, and keep the sort by last name. Fixes U42. Check by hand: the picker and the patients list show the same names.
7. **"Dernier rdv." only once the séance has started.**
   - Add a `now` argument ("HH:MM") to `patientList.list`, checked with `isValidTime` (`lib/time.ts`).
   - The last séance is the latest one with `date < today`, or with `date === today && time <= now`.
   - In `patients-list.tsx`, round `now` down to the quarter hour, so the query arguments change at most every 15 minutes.
   - Fixes U43. Check by hand: a séance today at 17:00 is not the "Dernier rdv." at 16:50, and it is from 17:00.
8. **Keep what the user typed.**
   - In `components/patient-form.tsx:80,97,115`, raise `maxLength` to 120.
   - In `convex/lib/patientValidation.ts`, refuse a name or an email longer than 120 characters, with a message under the field.
   - In `components/date-select.tsx`, build the day list from `getDaysInMonth` of the chosen month and year, instead of the fixed `DAYS` (`:29`).
   - When a change of month or year makes the day invalid, clear the day and show "Choisissez le jour", instead of moving it to the last day of the month (`:80`).
   - Fixes U38 and U39. Check by hand: a 62-character last name is saved in full; February 2001 offers 28 days; changing 31 March to April asks for the day again.
9. **French copy.** Apply the U41 copy from the 2026-12-14 report:
   - Dialog titles: "Ajouter une séance" (`agenda.tsx:164`, `patient-actions.tsx:71`).
   - French spacing: "Séance ajoutée !" and "… séances ajoutées !" (`seance-create-modal.tsx:204`), and "Nombre de séances :" (`seance-create-modal.tsx:371` and `invoice-template.ts:112`).
   - Placeholders: "Jeanne", "Dupont" and "jeanne.dupont@exemple.fr" (`patient-form.tsx`).
   - Button: "Enregistrer" in `note-modal.tsx:74`.
   - Fixes U41. Check by hand: the toasts and the invoice PDF show the new texts.

### Phase 16: Invoice identifiers and numbering

Decided on 2026-12-14: invoices show the practitioner's professional identifiers and a sequential number (U36). Do the steps in order. 16.1 and 16.2 change the schema, so CLAUDE.md rule 5 applies. Both only add optional fields or a new table, so no existing document needs a backfill; each PR says so.

1. **Identifiers on the profile.**
   - Add optional `siret`, `adeliOrRpps` and `address` (`v.optional(v.string())`) to `practitioners` in `convex/schema.ts` and to `practitioners.upsert`.
   - In `validatePractitionerFields` (`convex/lib/practitionerValidation.ts`), check the format: once spaces are removed, a SIRET has 14 digits, an ADELI number 9 and an RPPS number 11. Each field is optional, but a value that is set must be valid.
   - Add the three fields, with a hint each, to the settings page (`app/(dashboard)/settings/page.tsx`).
   - Check by hand: a profile without them still saves; a 13-digit SIRET is refused under the field; a second Clerk account cannot read the first one's values.
2. **The `invoices` table and number assignment.**
   - Table `invoices`: `userId`, `patientId`, `year`, `month`, `sequence` (a number), `number` (a string, `YYYY-NNNN`) and `issuedAt`. Indexes: `by_user_patient_month` and `by_user_year_sequence`.
   - Add `convex/invoices.ts` with an `issue({ patientId, year, month })` mutation. It uses `requireUserId` and `getOwned` (`convex/lib/auth.ts`) and declares a `returns` validator.
   - If that patient and month already have an invoice, `issue` returns its number. Otherwise it takes the user's highest `sequence` for that year, plus 1. Convex mutations are serialisable, so two calls cannot get the same number.
   - Deleting a patient keeps their invoices, so an issued number is never reused. Say so in the comment of the `patients` trigger in `convex/lib/triggers.ts`.
   - Check by hand: issuing twice for the same patient and month gives the same number; the next patient gets the next number; a second account's numbering starts at 0001.
3. **Print them on the invoice.**
   - `/api/generate-invoice` takes `patientId`, `year`, `month` and `issue` (a boolean). Validate them the way `parseInvoiceData` validates the other fields.
   - With `issue: true`, the route calls `fetchMutation(api.invoices.issue, …, { token })` and prints "Facture n° YYYY-NNNN". Without it (the preview), it prints "Aperçu : numéro attribué au téléchargement ou à l'envoi".
   - `invoice-template.ts` prints the SIRET, the ADELI or RPPS number and the address when they are set, escaped with `escapeHtml`.
   - On the invoice page, "Télécharger le PDF" and both send paths call the route with `issue: true` before `/api/generate-pdf`. The preview never assigns a number.
   - Do this step after 15.9, which also edits `invoice-template.ts`.
   - Fixes U36. Check by hand with two Clerk accounts: a preview assigns no number; a download prints one, and a second download for the same month prints the same one; the identifiers show when set and disappear when cleared.

### Phase 17: Hygiene

These steps are independent and small.

1. **Update CLAUDE.md.** Change "React 18" to "React 19" (`CLAUDE.md:17`). Fixes N6.
2. **Drop the unused index.** Remove `.index("by_date", ["date"])` from `seances` (`convex/schema.ts:22`). No function uses it (grep on 2026-12-14). Removing an index needs no data migration. Fixes N7. Check by hand: `npx convex dev --once` pushes without error, and the agenda, billing and patient pages load.
3. **Require the month and the year.** In `seance.monthly_seance_by_patient_id` (`convex/seance.ts:244-256`), make `month` and `year` required and drop the `new Date()` fallback. The only caller, `facturation/components/seance-table.tsx:68`, already passes both. Fixes N8. Check by hand: the invoice page lists the month's séances as before.
4. **Remove the unused secret (manual, no PR).** Delete `BLOB_READ_WRITE_TOKEN` from `.env.local`, and from the Vercel project's environment variables if it is set there. Fixes N9.

After phases 14 to 17, run the audit again:
- Run the checks of section 1.
- Check every ID from S1 to D9, N1 to N9 and U1 to U43.
- Update the audit date at the top of this file.
- Run the manual smoke test with two Clerk accounts, including the invoice numbering.
- Run the `ux-audit` skill with `.audit/config.yml` and the same persona (`.audit/personas/solo-practitioner.md`). Phase 14 must clear its hard gates.

Done on 2026-12-14, after 17.3, with 17.4 (N9) and 13.5 (U29) still open. Phase 14 cleared its gates. The `ux-audit` still fails, on new gates found in open dialogs and menus (U44 to U46). The results are in 1.2 and 2.10.

### Phase 18: Accessibility in dialogs and menus, booking on another week

These steps fix the findings of the re-audit after phase 17 (see 2.10). 18.1 to 18.3 clear its hard gates, so do them first. All of them are independent and small, and none of them changes the schema.

1. **Name every control of the séance dialogs.**
   - In `components/modals/seance-create-modal.tsx`, give the controls `id="seance-type"`, `id="seance-duration"`, `id="recurring"`, `id="recurrence-frequency"` and `id="recurrence-count"`, and give their labels the matching `htmlFor`. Today the duration label reuses `htmlFor="type"`.
   - Add a visible `<Label htmlFor="recurrence-frequency">Fréquence</Label>` above the frequency select.
   - In `components/modals/split-seance-modal.tsx:87-89`, put `id="split-duration"` on the `SelectTrigger` and `htmlFor="split-duration"` on its label.
   - Fixes U44. Check by hand: with "Récurrence ?" ticked, axe on the open dialog reports no `button-name` and no `label` violation. Clicking the text "Récurrence ?" ticks the box. The split dialog passes axe too.
2. **Contrast of the green badges.** In `app/globals.css:46`, set `--success: 152 45% 30%;` (5.24:1 on `--success-soft`, 6.0:1 on white). Fixes U45. Check by hand: axe on the open "Statut du suivi" submenu reports no `color-contrast` violation, and the "Terminé" and "Payé" badges still read as green.
3. **Menus that do not hide focusable content.** Pass `modal={false}` to `<DropdownMenu>` in `app/(dashboard)/_components/seance-actions.tsx:118` and `components/patient-actions.tsx:58`. Fixes U46. Check by hand: with a menu open, axe reports no `aria-hidden-focus` violation. Escape and an outside click still close the menu, the arrow keys still move through it, and the dialogs it opens still trap focus.
4. **Book on the week shown.** In the "Nouvelle séance" `onClick` (`app/(dashboard)/_components/agenda.tsx:258`), when `shownDays` does not contain today, call `setSlot({ date: shownDays[0].iso })` with no time, instead of `nextQuarterHourSlot()`. Fixes U47. Check by hand: on next week, the dialog proposes that week's Monday and asks for the time. On the current week it still proposes the next quarter hour, and the saved séance is on screen.
5. **French copy and toasts.**
   - Add a space before "!" in `components/patient-actions.tsx:53` and in `app/(dashboard)/facturation/[patientId]/page.tsx:179,253,287,322`.
   - Remove the `useEffect` toast from `app/(dashboard)/_components/no-patients-found.tsx:8-10`, along with its now unused imports.
   - When a week spans two years, `formatWeekHeader` (`agenda.tsx`) gives "Décembre 2026 - Janvier 2027".
   - Fixes U48, U49 and U50. Check by hand: deleting the only search result shows one toast, "Patient supprimé !". The week of 28/12/2026 shows both years.

After phase 18, run the `ux-audit` again. This time, run axe with each dialog and menu open as well as on each route. Phase 18 must clear the gates of U44 to U46.

Done on 2026-12-14, on `main` at `eeaaa40`. Phase 18 cleared the gates of U44 to U46, and U47 to U50 are fixed. The `ux-audit` still fails, on three axe "serious" violations in the lists and pickers that the dialogs open (U51 to U53). The results are in 1.3 and 2.11.

### Phase 19: Names and lists inside the dialogs

These steps fix the findings of the `ux-audit` after phase 18 (see 2.11). 19.1 to 19.3 clear its hard gates. All of them are independent, and none of them changes the schema.

1. **Name the time picker.** In `components/time-picker.tsx:41`, replace `<DialogTitle hidden/>` with `<DialogTitle className="sr-only">Choisir une heure</DialogTitle>`. Fixes U52. Check by hand: axe with the time picker open (from "Nouvelle séance", "Déplacer la séance" and "Séance écourtée ?") reports no `aria-dialog-name`.
2. **Name the patient picker.** In `components/modals/seance-create-modal.tsx:254`, add `aria-label="Rechercher un patient"` to `<PopoverContent>`. Fixes U53. Check by hand: axe with the picker open reports no `aria-dialog-name`.
3. **Native date lists.** In `components/date-select.tsx`, replace the three Radix `<Select>` with native `<select>` elements. Keep the `aria-label` values "Jour", "Mois" and "Année", the same `value`, `disabled` and `handleDateChange(v, "day" | "month" | "year")` contract, and the input classes through `cn()`, so the five callers do not change. Fixes U51. Check by hand: axe with each list focused, in the four dialogs and on the patient page in edit mode, reports no `scrollable-region-focusable` and no `aria-hidden-focus`. 31 February still cannot be chosen (U39), and the day hint still shows.
4. **Give focus back after the note dialog.** In `app/(dashboard)/_components/seance-actions.tsx`, move `<NoteModal … />` out of `<DropdownMenuContent>` to a sibling after `</DropdownMenu>` (wrap both in a fragment), and drop `e.preventDefault()` from the note item's `onSelect`. Fixes U54. Check by hand: open "Ajouter une note" from the menu with the keyboard, press Escape: the menu is closed and focus is on the séance block. Saving a note still works.
5. **No empty band.** Remove `min-h-36` from the recurrence `div` in `components/modals/seance-create-modal.tsx:350`. Fixes U55. Check by hand: at 1366x657 and 375x667, ticking "Récurrence ?" grows the dialog and "Enregistrer" can still be scrolled into view (U30).

After phase 19, run the `ux-audit` again in the same way: axe on each route, and with each menu, dialog, list and picker open.

Done on 2026-12-14, on `main` at `a2aa1cc`. U51 to U55 are fixed. The `ux-audit` still fails, on the billing page's patient list (U56), which no earlier run opened. The results are in 1.4 and 2.12.

### Phase 20: Lists on the billing page, one select style, one menu behaviour

These steps fix the findings of the `ux-audit` after phase 19 (see 2.12). 20.1 clears its hard gate, so do it first. None of them changes the schema.

1. **A native select primitive, used for the billing patient list.**
   - Add `components/ui/native-select.tsx`: a `NativeSelect` (`forwardRef` on `<select>`) styled like `SelectTrigger` (`h-10`, `rounded-md`, `border-input`, `bg-white`, `shadow-sm`, `focus:ring-1 focus:ring-ring`, `disabled:opacity-50`), with `appearance-none`, `pr-8` and an absolutely placed lucide `ChevronDown` (`h-4 w-4 opacity-50`, `pointer-events-none`, `aria-hidden="true"`). `className` goes on the wrapping `div`, every other prop on the `<select>`. An optional `placeholder` renders `<option value="" disabled hidden>` and greys the text while `value` is empty. A draft with this shape is in the working tree of the audit, untracked.
   - In `app/(dashboard)/facturation/[patientId]/page.tsx:361-377`, replace the `<Select>` with `<NativeSelect aria-label="Patient" placeholder="Sélectionner un patient..." value={selectedPatientId ?? ""} onChange={(e) => { setSelectedPatientId(e.target.value); router.push(`/facturation/${e.target.value}`); }}>`, one `<option value={patient._id}>` per patient. Drop the `Select*` import if nothing else in the file uses it.
   - Fixes U56. Check by hand: with the list focused, axe reports no `scrollable-region-focusable` and no `aria-hidden-focus`. Picking a patient opens their billing page. At 375 px nothing overflows the viewport.
2. **Sort the billing patient list.** In the same file, sort `patients` in a `useMemo` by `lastName` then `firstName` with `localeCompare(…, "fr")`, and render each option as `{patient.lastName} {patient.firstName}`. Fixes U58. Check by hand: with the 503-patient account, the list is alphabetical by surname, and typing "Mar" on the focused list jumps to the first "Martin".
3. **One select style in the forms.** In `components/date-select.tsx`, render the three lists with `NativeSelect` from 20.1. Keep `aria-label`, `aria-invalid`, `aria-describedby`, `value`, `disabled` and `onChange` as they are, put the width classes (`w-20`, `w-32`) on the primitive's `className`, and use `placeholder` "Jour", "Mois" and "Année" in place of the disabled empty option. Keep `text-foreground` on the options. Fixes U57. Check by hand: in "Nouvelle séance", the date lists show the same chevron as "Type de séance". The U51 checks of 19.3 still pass, and 31 February still asks for the day.
4. **The same end state after every séance-menu dialog.**
   - Give `UpdateModal`, `SplitSeanceModal` and `ConfirmModal` an optional controlled mode: `open` and `onOpenChange` props, the trigger rendered only when `children` is given, and the `returnFocusRef` prop of `NoteModal` (19.4), used in `onCloseAutoFocus`. Their other callers (`patient-actions.tsx`, the note delete, the invoice send) keep the trigger mode unchanged.
   - In `app/(dashboard)/_components/seance-actions.tsx`, open the three dialogs from state set in the items' `onSelect` (without `e.preventDefault()`), and render them after `</DropdownMenu>`, next to `<NoteModal>`, with `returnFocusRef={triggerRef}`.
   - Fixes U59. Check by hand: from the séance menu with the keyboard, Escape in "Déplacer la séance", "Séance écourtée ?" and "Supprimer" leaves the menu closed and focus on the séance block. Moving, splitting and deleting still work, and the patient row menu's delete is unchanged.

After phase 20, run the `ux-audit` again in the same way: axe on each route, and with each menu, dialog, list and picker open, including the billing page's patient list.

Done on 2026-12-15, on `main` at `501d90d`. U56, U57 and U59 are fixed, and U58 is fixed except for typing on the closed list (U62). The `ux-audit` still fails, on the inline note editor (U60) and on the billing page below 1024 px (U61), both older than phase 20. The results are in 1.5 and 2.13.

### Phase 21: Note editor, billing page on a phone, remaining focus fixes

These steps fix the findings of the `ux-audit` after phase 20 (see 2.13). 21.1 and 21.2 clear its hard gates, so do them first. None of them changes the schema.

1. **Name the inline note editor and keep the focus.** In `app/(dashboard)/patients/components/patient-notes.tsx`:
   - In the edit branch (`:53`), show the same `<h3>` date heading as in the read branch (`:70`) above the textarea.
   - Give the `<Textarea>` `autoFocus` and an `aria-label`: `Note du ${formatDateToFrLocale(note.seanceDate)}`, or "Note d'une séance supprimée" when `seanceDate` is missing.
   - Give focus back to the pencil when the editor closes, after "Annuler" and after a successful "Enregistrer". The pencil is unmounted while editing, so store the note id in a ref when closing, and focus the button from its `ref` callback when it mounts with that id.
   - Fixes U60. Check by hand: axe with the editor open, at 1440 and 375 px, reports no `label` violation. With the keyboard, Enter on the pencil puts the caret in the text, and "Annuler" and "Enregistrer" both put focus back on that note's pencil. With several notes, the right pencil gets it.
2. **One scrolling page on the billing page below `lg`.** In `app/(dashboard)/facturation/[patientId]/page.tsx`:
   - Grid (`:355`): `grid grid-cols-1 gap-6 p-8 pb-24 lg:h-full lg:grid-cols-2 lg:pb-8`. The bottom padding keeps the end of the page clear of the fixed `MobileNav`.
   - Left column (`:360`): `flex flex-col gap-8 no-scrollbar lg:min-h-0 lg:overflow-auto`.
   - Send and download buttons (`:415`): `flex flex-col gap-4 sm:flex-row sm:items-center`. Do not use `flex-wrap`: both buttons are `w-full`, so they would stack on a laptop too.
   - The preview card is now below the form on a phone. Put a ref on it (`:473`) and, once `handlePreview` has set the invoice, call `scrollIntoView({ block: "start" })`, with smooth scrolling only when reduced motion is not requested (as `agenda.tsx` does).
   - Fixes U61. The audit tried equivalent CSS in the live page, but not these exact classes nor `pb-24`. Check by hand: at 375x667, 390x844 and 768x1024, the séances and all the buttons are visible by scrolling the page, nothing overflows sideways, and the end of the preview is not under the nav. "Prévisualiser la facture" brings the preview into view. At 1024 and 1440 px the two columns look as before.
3. **Typing a surname on the closed patient list.** In the same file:
   - In the `NativeSelect`'s `onChange` (`:375`), keep `setSelectedPatientId` and run `router.push` from a timer, 700 ms after the last change. Keep the timer in a ref, clear it on each change and on unmount, and do not navigate when the final choice is the current `patientId`.
   - While `selectedPatientId !== patientId`, disable "Prévisualiser la facture", "Télécharger le PDF" and both send buttons: the list already names the next patient while the page still acts on the current one.
   - Keep the ArrowUp and ArrowDown handler, which opens the list. Do not extend it to letters: the audit tried it, and the letter that opens the list is lost.
   - Fixes U62 and completes U58. Cost: a choice made with the mouse also waits 700 ms. Check by hand: with the list focused and closed, "Martin" opens "Martin Lucas" and "Simon" opens "Simon Hugo", with one navigation each. Picking with the mouse still works, Back returns to the previous patient, and the invoice buttons are disabled during the wait. Try it in each browser you support.
4. **The same end state in the patient row menu.** In `components/patient-actions.tsx`, follow the pattern of 20.4, with a `triggerRef` on `DropdownMenuTrigger` and no `e.preventDefault()` in the two items:
   - "Supprimer": open `ConfirmModal` from local state, rendered after `</DropdownMenu>` with `open`, `onOpenChange` and `returnFocusRef={triggerRef}`.
   - "Ajouter une séance": `SeanceModal` opens from a global store (`useSeanceModal`), so one mounted instance per row would open them all. Make its `children` optional in `components/modals/seance-create-modal.tsx` (no `DialogTrigger` without it, as in `ConfirmModal`). Render it after `</DropdownMenu>` only while a local flag is set: the item's `onSelect` sets the flag and calls the store's `onOpen`. In `onCloseAutoFocus`, call `event.preventDefault()`, focus `triggerRef` and clear the flag.
   - Fixes U63. Check by hand: from a row menu with the keyboard, Escape in both dialogs leaves the menu closed and focus on that row's "Actions" button. Open "Ajouter une séance" on one row, close it, then open it on another: one dialog shows, for the right patient. Booking and deleting still work, and "Nouvelle séance" in the agenda is unchanged.
5. **Note dialog: focus and wording.**
   - In `app/(dashboard)/_components/last-seance.tsx`, put a ref on the "Voir la note" button and pass it to `<NoteModal>` as `returnFocusRef`.
   - In `components/modals/note-modal.tsx:58-63`, add `confirmLabel="Supprimer"` and `destructive` to the `ConfirmModal`.
   - Fixes U64 and U65. Check by hand: Escape in "Voir la note" puts focus back on that button. Deleting a note asks to confirm with a red "Supprimer", from the patient list and from the séance menu.

After phase 21, run the `ux-audit` again in the same way, with two additions: axe with the inline note editor open, and a check for squeezed inner scroll areas on every route at 375x667 and 768x1024 (`scripts/s29.mjs` in the phase 20 evidence).

Merged on 2026-12-17 (PRs #124 to #128, `main` at `57d940a`). The `ux-audit` after phase 21 has not been run yet. The visual, brand and design-system audits of the same day ran on this commit (see 1.6 and 2.14); they did not recheck U60 to U65.

### Phases 22 to 26: visual consistency, brand and design system

These phases fix the findings of 2.14, in the order asked by prompt 4 of `docs/ui-upgrade-prompts.md`: quick wins, then tokens and primitives, then screens, then the invoice and the email, then the assets. None of them changes the schema or adds a dependency.

Every step follows `CLAUDE.md`, `front-conventions`, `docs/brand-guidelines.md` and `docs/design-system.md`. Primitives in `components/ui/` are extended, not duplicated. Tokens stay in `app/globals.css` and `tailwind.config.ts`: do not run `sync-brand-to-tokens.cjs`, `--persist`, `--force` or `shadcn init`. PRs that change the look include before and after screenshots at 375 and 1440 px, with test data only.

Merged between 2026-12-17 and 2026-12-18 (PRs #129 to #152, `main` at `4b881b7`); 22.1, 26.1 and 26.2 were done at prompt 5. Checked by the `ux-audit` of 2026-12-18 (1.7): every step does what it says, except 22.3, which hides two columns but does not make the patient table fit a phone (U67, step 27.2).

One step needs a decision before it starts: **23.4** (the value of `--input`). The logo was chosen at prompt 5 (26.1, done). The others can start after review of this plan.

### Phase 22: Quick wins

Five independent steps, each a few lines.

1. **Empty states without `note.svg`.** Done at prompt 5 (2026-12-17), in another way: `public/note.svg` was redrawn as an 867-byte vector illustration in the palette (patient cards), so `empty-patients.tsx` and `no-patients-found.tsx` are unchanged. Fixes V1 and B3 for the empty states. Checked at 375 and 1440 px with a search that matches no patient (`.audit/evidence/2026-12-17-logo/empty-search-*.png`). Nothing left to do in this step.
2. **The séance menu stays on screen on a phone.** Pass `isPhone` from `agenda.tsx` (`:76`) to `Day`, then to `Seance`, and in `seance.tsx:21` use `side={isPhone ? "bottom" : "right"}`. Fixes V2. Check by hand: at 375 px, the menu of a séance opens below it and all six items can be read and tapped; with a séance at 19:30, Radix opens it above. At 1440 px it still opens to the right.
3. **The patient list on a phone, badges on one line.** In `app/(dashboard)/_components/patients-list.tsx`, add `hidden md:table-cell` to the « Email » and « Dernier rdv. » heads (`:84`, `:86`) and to their cells (`:100` and the last-séance cell). Add `whitespace-nowrap` to the badge in `patient-status.tsx:34` and in `seance-status.tsx:62`. Fixes V8 and the wrap of V6 (23.6 replaces both badges later and keeps `whitespace-nowrap`). Check by hand: at 375 px, name, status, billing and the « Actions » button fit without sideways scrolling. At 1440 px, « En attente » and « Aucune séance » are on one line, and more rows fit on the screen.
4. **« Mois actuel » stays in its card.** In `app/(dashboard)/facturation/components/seance-table.tsx:127`, make the row `flex w-full flex-wrap items-center justify-between gap-2 mb-4`. Fixes V13. Check by hand: at 375 px, on a month other than the current one, the button wraps under the month navigator, inside the card.
5. **A visible loading spinner.** In `components/auth/loading.tsx:30`, replace `text-gray-200 animate-spin dark:text-gray-600 fill-background` with `text-border animate-spin fill-brand`. Fixes V11 and part of T6. Check by hand: with the network throttled in DevTools, every route shows a blue arc turning on a light track while it loads.

### Phase 23: Tokens and primitives

23.1 goes first: it fixes keyboard focus and errors. 23.2 and 23.3 come after it, because they edit the same primitives.

1. **Focus and error states of the fields, one `Textarea`.**
   - Focus: remove `focus-visible:outline-none` from `input.tsx:11` and `textarea.tsx:12`, and remove the `outline-none`, `focus:ring-*`, `focus-visible:ring-*` and `ring-offset-*` classes from `select.tsx:22` (trigger), `native-select.tsx:28`, `checkbox.tsx:16`, `switch.tsx:14` and the close button of `dialog.tsx:47`. They all fall back on the global `:focus-visible` outline of `app/globals.css`, like `Button`.
   - Error: add `aria-[invalid=true]:border-destructive` to `Input`, `Textarea`, `SelectTrigger` and `NativeSelect`, and to the patient picker button in `components/modals/seance-create-modal.tsx:245`, which already sets `aria-invalid`.
   - `Textarea`: same base as `Input`: `flex min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 text-base md:text-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50`, without `shadow-inset` and `rounded-2xl`. Drop the `bg-card` overrides of its three callers; keep their heights.
   - Fixes T1, T2, T3 and T11. Check by hand: tab through `/settings`, the patient form in edit mode and the « Nouvelle séance » dialog: every field, list, checkbox and switch shows the same 2 px blue outline, and a mouse click on a list shows none. A SIRET of « 12 » turns its border red; submitting the séance dialog empty turns the patient, type and duration borders red. The note fields (patient page, note dialog, custom mail) have a border and the same focus.
2. **Token clean-up.**
   - `app/globals.css`: add `--gold-foreground: 38 70% 32%;` next to `--gold-soft`; remove `--background-light`.
   - `tailwind.config.ts`: add `gold.foreground`; remove `backgroundLight`; remove the `inset`, `right-md` and `bottom-md` shadows (unused after 23.1); add `xl: 'calc(var(--radius) + 2px)'` to `borderRadius`.
   - Replace `text-[hsl(38_70%_32%)]` with `text-gold-foreground` in `patient-status.tsx:22`, `seance-status.tsx:54`, `patient-actions.tsx:130` and `practitioner-profile-banner.tsx:18`. Replace `from-backgroundLight` with `from-background` in `components/time-picker.tsx:42-43`.
   - Remove the `confirm` variant from `button.tsx:23` (no caller).
   - Fixes T5, T9 and T10. Expected visual change: none. Check by hand: the « En attente » badge, the profile banner, the time picker fade and the cards look the same as before at 1440 px.
3. **Primitives on tokens only.** `bg-white` → `bg-card` in `input.tsx`, `select.tsx`, `native-select.tsx`, `checkbox.tsx` and the switch thumb; `text-white` → `text-primary-foreground` in `_components/seance.tsx:39`; overlay `bg-black/80` → `bg-foreground/50` in `dialog.tsx:24` and `alert-dialog.tsx:21`; `shadow-md`, `shadow-lg` and `shadow-xl` → `shadow-lift` on the menus, popover, select list, chart tooltip, switch thumb and time picker; remove `shadow-sm` from the fields. Fixes T6, T7 and T8. Check by hand: dialogs darken the page in navy and the agenda stays faintly visible behind them; menus and lists float with the same shadow as hovered cards; the bilan block text is cream.
4. **Field borders at 3:1 (decision).** Change `--input` in `app/globals.css:52` to `47 10% 55%` (3.09:1 on white). It also draws the border of `outline` buttons and checkboxes. If it looks too hard, keep `--input` and give the fields only `border-foreground/50` (3.09:1; `/40` gives 2.37:1, under 3:1). Add `hover:border-foreground/60` (4.13:1) to the fields in either case: it must be darker than the resting border, and `/40` is lighter than the new `--input`. The séance rows of `seance-table.tsx` and `patient-seances.tsx` hover with `border-input`: move them to `hover:border-foreground/20` so they keep their soft hover. Fixes T4 and T13. Check by hand: look at `/settings`, the patient form, the séance dialog, the billing page and the agenda header at 1440 and 375 px before merging; the off switch on `/facturation` is clearly visible.
5. **The patient page in read mode.** In `app/(dashboard)/patients/[patientId]/page.tsx`, render `PatientForm` only in edit mode. In read mode, show a `<dl>` with « Prénom », « Nom », « E-mail », « Date de naissance » (`formatDateToFrLocale`) and « Paiement direct » (« Oui » or « Non »), labels in `text-xs text-muted-foreground`, values in `text-sm text-foreground`. « Modifier les informations personnelles » switches to the form, as today. Fixes T12 and V9. A `readOnly` input would not work: `<select>` and the checkbox have no read-only state. Check by hand: values read at full contrast; long names and emails wrap at 375 px; edit, save and cancel still work, and focus goes to the first field when the form opens.
6. **One badge primitive.**
   - Add `components/ui/badge.tsx` with `cva`, like `button.tsx`: base `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium`; variants `info` (`text-brand bg-brand-soft`), `warning` (`text-gold-foreground bg-gold-soft`), `success`, `danger` (`text-destructive bg-destructive-soft`), `neutral` (`text-foreground/80 bg-muted`); an optional `dot`; `asChild` with `Slot`.
   - One meaning per colour (charter §2): blue = in progress, gold = waiting for the practitioner, green = done, red = late, neutral = nothing to do. Follow-up status: « Actif » `info`, « En attente » `warning`, « Terminé » `success`, with a dot. Billing status: « À facturer » `warning`, « En cours » and « Paiement partiel » `info`, « Payé » `success`, « En retard » `danger`, « Aucune séance » `neutral`, without a dot. « Facturée » in the séance lists: `neutral`.
   - Use it in `patient-status.tsx`, `seance-status.tsx` (`asChild` on the existing `button`, with an `ArrowRight` of `size-3` shown on hover instead of the 1 px lift), `patient-seances.tsx:25` and `seance-table.tsx:44`.
   - Fixes T15, V7 and B16, and the 4.39:1 pill. Check by hand: on `/patients` at 1440 px, no row shows the same colour for two different meanings; badges stay on one line; the billing badge still opens the billing page and shows its arrow on hover and focus.
7. **Dialog buttons.** « Annuler » in `variant="link"` in `patient-create-modal.tsx:65`; « Enregistrer » without variant (navy) and both buttons in a `DialogFooter` in `note-modal.tsx:84-91`; remove `className="w-32"` from « Enregistrer » in `seance-create-modal.tsx:402`; close cross of `dialog.tsx:47` given a 40x40 hit area (`flex size-10 items-center justify-center -m-3`). Fixes T14 and V15. Check by hand: at 375 and 1440 px, the patient, séance and note dialogs end the same way: « Enregistrer » in navy, « Annuler » as a link, full width on a phone.

### Phase 24: Screens

24.1 and 24.2 edit the agenda in that order. 24.3 comes after 22.2 and 23.3 (same file). 24.5 comes after 24.4. 24.7 touches many files, so merge it last in the phase.

1. **Agenda header on one line on a phone.** In `app/(dashboard)/_components/agenda.tsx:245-283`, put the week or day arrows next to the title in one group, and the two buttons in the other. Below `sm`, « Nouvelle séance » keeps its `CalendarPlus` icon and wraps its label in `<span className="hidden sm:inline">`, with `aria-label="Nouvelle séance"` on the button. Part of V3. Check by hand: at 375 px, the header takes two rows at most and the grid shows more hours than the 7.3 measured; at 768 and 1440 px it looks as before.
2. **Half-hour slots on a phone.** In `app/(dashboard)/_components/day.tsx`, when `isPhone` (from 22.2) is true, render two slot buttons per hour (`:00` and `:30`, `h-8`) instead of four of `h-4`. Keep the grid scale of 1rem per quarter hour, which `seance.tsx` and `agenda.tsx` (`offsetOfMinutes`) rely on. Do not change the scale itself. Rest of V3. Check by hand: at 375 px, tapping 10:30 opens « Nouvelle séance » at 10:30; quarter-hour times are still available from the time picker; séance blocks sit at the same place as before.
3. **Short séances readable in the week.** In `_components/seance.tsx`, below 3rem, show one line: the patient's name and the start time, truncated. Give the button an `aria-label` with the name, the time range and the type. Use `text-xs` instead of `text-[11px]` and `text-[10px]`. Fixes V14 and B17. Check by hand: at 768 and 1440 px, a 30 min séance reads « Chloé N'Diaye 18:30 », a 45 min séance shows its type, and a screen reader announces the full details.
4. **Billing chart and cards that agree.**
   - In `lib/billing.ts`, add to `BillingStats`: `amountTotal` (sum of `total`), `billedUnpaid` (`max(billed - paid, 0)`) and `toBill` (`total - max(billed, paid)`). Base `paymentProgress` on `total`.
   - In `app/(dashboard)/facturation/page.tsx:110`, chart segments: `payedSeances = paid`, `billedSeances = billedUnpaid`, `unbilledSeances = toBill`; same numbers in `chartLabel` (`:115`). Centre: the `toBill` count and « à facturer ». Below the ring, a legend of three rows: dot, « Payées », « Facturées, en attente », « À facturer », and the count. When `total` is 0, show « Aucune séance ce mois-ci » instead of the ring.
   - Cards: « Séances du mois » shows `amountTotal` « au total » and the amount « encaissés »; « Séances payées » reads « 3 sur 7 séances payées ».
   - Fixes V4, V5 and T17. Check by hand with test data: mark a patient's month as paid after billing it; the ring, the legend and the cards add up to the table, and no séance counts twice. A month without séances shows the sentence.
5. **A home page that helps between two séances.** Add `app/(dashboard)/_components/today-overview.tsx` (client): today's séances from `api.agenda.week` with `from` and `to` set to today (`formatDate`), sorted by time, each with time, patient and type, linking to `/agenda`; « Aucune séance aujourd'hui » when empty; `Skeleton` rows while loading. Next to it, « N séances à facturer ce mois-ci » from `api.seance.get_monthly_billing` and `toBill` (24.4), linking to `/facturation`. In `app/(dashboard)/page.tsx`, put it under the header, and keep the three cards below it, smaller. Their images were redrawn at prompt 5 as vector diagrams of the current screens (about 3 KB each, no text, no patient name), so they can stay; drop them only if the page no longer fits in one screen at 375 px. Fixes V10. Check by hand: with séances today, the next ones are listed in order; with none, the sentence shows; at 375 px the page fits in about one screen.
6. **Say when the connection is lost.** Add `app/(dashboard)/_components/connection-banner.tsx` (client): `useConvex()` then, every 2 s, `client.connectionState()`; when `hasEverConnected` is true and `isWebSocketConnected` has been false for 3 s, show a `role="status"` bar « Connexion perdue. Reconnexion en cours… » above the content, in `bg-gold-soft text-gold-foreground`. Mount it in `app/(dashboard)/layout.tsx`. Fields checked in `convex` 1.21.0 (`browser/sync/client.d.ts:72`). Fixes V12. Check by hand: in DevTools, go offline on `/patients`: the bar shows within about 5 s and goes away once back online, without a reload.
7. **Interface wording and icons.** Apply `docs/brand-guidelines.md` §5 to §7. Fixes B4 to B15:
   - « Règlement direct » → « Paiement direct » (`patient-form.tsx:150`).
   - « Séance scindée avec succès ! » → « Séance écourtée » (`seance-actions.tsx:118`).
   - « email » → « e-mail » in visible text: « Envoyer par e-mail », « Envoyer un e-mail personnalisé », the toasts (`facturation/[patientId]/page.tsx:349,448,470`).
   - No « ! » in the 17 toasts (`grep -rn "toast\." app components`); errors without the trailing « … » and with an action (« Réessayez. »), for example « La génération de la facture a échoué. Réessayez. » (`:226`).
   - « ont été mise à jour » → « ont été mises à jour » (`patients/[patientId]/page.tsx:66`).
   - « Dernier rdv. » → « Dernière séance » (`patients-list.tsx:86`).
   - Three dots → « … » in « Vérification… », « Chargement… » and the « Sélectionner un … » placeholders.
   - « Informations personnelles » → « Ajouter un patient » (`patient-create-modal.tsx:60`); « Nouvelle séance » → « Ajouter une séance » on the agenda button and its `aria-label` from 24.1 (`agenda.tsx:270`), to match the dialog title.
   - Icons: `ReceiptIcon` → `ReceiptEuro` (`user-menu.tsx:12`), `HandCoins` → `ReceiptEuro` (`seance-actions.tsx:142`), `ClipboardPlus` → `Pencil` (`patients/[patientId]/page.tsx:124`), `Shuffle` → `CalendarClock` (`seance-actions.tsx:163`).
   - Check by hand: walk the four sections at 1440 px and trigger one toast of each kind (add, edit, delete, error by going offline). No « ! », no « email », and the billing icon shows « € ».
8. **Sign-in in the app's look.** In `providers/convex-client-provider.tsx:19`, pass `appearance={{ variables: { colorPrimary: "#1D2734", colorText: "#1D2734", fontFamily: "var(--font-sans)", borderRadius: "0.625rem" } }}` to `ClerkProvider`. In the Clerk dashboard (manual), rename the application « Pollorga ». Fixes V16 and B2. Check by hand: `/sign-in` shows a navy « Continuer » button without gradient, in Hanken Grotesk, and « pour continuer vers Pollorga ». Check the sign-in by code and by password still work.

### Phase 25: Invoice and email

The two steps are independent. Do not send a real email: check the email by rendering the template to HTML, or with a test address on the Resend test domain.

1. **The invoice in the practitioner's identity and the palette.** In `app/api/generate-invoice/invoice-styles.ts`, declare the palette as constants at the top and replace every colour with the table of T16 in `docs/design-system.md`; font stack `"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif`; remove the table shadow and `tr:hover`; the total is the only highlighted element (bold, larger, navy). In `invoice-template.ts`: no 📧 or 💳; a non-breaking space before every « : » (« Date : », « Période : », « Sous-total : »); « Facture » and « Nouveau patient » in sentence case; amounts as `1 234 €`; an optional footer line « Facture établie avec Pollorga » in 12 px secondary text. Fixes T16 (invoice), B20 to B25. Check by hand: preview and download an invoice with test data; it prints on one A4 page, in navy, blue and cream, with no emoji and no violet.
2. **The patient email.** In `app/api/send/email-template.tsx`: a plain header on white with « Votre facture de décembre 2026 » in navy (no gradient, no shadow); one text block; the custom message as a quote with a left border in `#E0DDD2`; « Pour toute question, répondez simplement à cet e-mail. » instead of the fake button; no emoji; signed with the practitioner's name and profession (add a `profession` prop, passed from `practitioner.profession` in `app/api/send/route.ts:124`). Subject `Votre facture de ${date}` (`route.ts:123`). Fixes T16 (email), B26 to B32. Check by hand: render the template with and without a custom message, at 375 and 600 px wide; the text reads in the practitioner's voice and nothing looks clickable that is not a link.

### Phase 26: Assets

Prompt 5 of `docs/ui-upgrade-prompts.md` decides these. They wait for its proposals and your choice.

1. **Logo and favicon.** Done at prompt 5 (2026-12-17). Monogram « P » chosen from three hand-written SVG options (`.audit/evidence/2026-12-17-logo/preview.png`). `public/logo.svg`, `app/icon.svg`, `app/favicon.ico` (16, 32 and 48 px) and `app/apple-icon.png` (180 px); Next.js emits the three `<link>` tags (checked on `/sign-in`). The logo uses only navy, cream and gold, so the provisional palette stays (charter §4). Fixes B1 and U29. The bottom navigation at 375 px has no logo, as before; not changed.
2. **Illustrations.** Done at prompt 5. `note.svg` (8 MB bitmap) and the three home images (bitmap screenshots of the old brown interface; `facturation.svg` in English, `agenda.svg` showing a real name on every séance) were redrawn as one vector series in the palette, without text: 0.9 to 3.5 KB each, same file names, no code change. Checked on the home page and the empty search state at 375 and 1440 px (`.audit/evidence/2026-12-17-logo/`).

### Phase 27: Final fixes after the check of 2026-12-18

These steps fix the findings of 2.15. 27.1 clears the only hard gate, so do it first. All are independent; 27.5 is the only one under `convex/` and needs `npx convex dev` (or a deploy) to take effect. None changes the schema.

1. **An empty billing month without an empty table.** In `app/(dashboard)/facturation/page.tsx:303-320`, when `monthlySeances?.length === 0`, render `<p className="py-6 text-center text-sm text-muted-foreground">Aucune séance ce mois-ci.</p>` in the card instead of `<Table>`, and remove the empty-row branch. Fixes U66. Check by hand: axe on `/facturation` at 375 px for a month without séances reports no `scrollable-region-focusable`; a month with séances is unchanged at 375 and 1440 px.
2. **The patient table fits a phone.** In `app/(dashboard)/_components/patients-list.tsx`, add `hidden md:table-cell` to the « Statut du suivi » head (`:84`) and cell (`:101-103`). In `components/ui/table.tsx`, `TableHead` (`:76`) and `TableCell` (`:91`) take `px-2 first:pl-3 last:pr-3 md:px-4 md:first:pl-6 md:last:pr-6`. The audit measured 298 px needed for a 294 px box with these two changes (injected CSS), so also use `px-4 md:px-8` for the side padding of the `/patients` page container, or truncate the name cell. Fixes U67 and closes V8. Check by hand: at 375 px, name, billing badge and « … » of every row show without sideways scrolling; at 768 and 1440 px the table looks as before; the status is still on the patient page and in the row menu.
3. **Say when a séance was booked, and bound the years.** In `components/seance-slot-fields.tsx:39-43`, pass `minYear={currentYear - 1}` and `maxYear={currentYear + 2}` to `DateSelect`. In `components/modals/seance-create-modal.tsx:208`, toast `Séance ajoutée le ${formatDateToFrLocale(date)} à ${time}` for one séance, and « N séances ajoutées à partir du … » for a recurrence. Fixes U68. Check by hand: the year list of « Ajouter une séance », « Déplacer la séance » and « Séance écourtée ? » has four years; booking on another week shows the date in the toast. The birth date list of the patient form is unchanged.
4. **Name the patient in the row-menu séance dialog.** In `components/patient-actions.tsx:156`, ``description={`Pour ${firstName} ${lastName}.`}``. Fixes U69. Check by hand: « Ajouter une séance » from a row reads « Pour Chloé N'Diaye. »; from the agenda the description is unchanged.
5. **Same-day séances in time order on the billing page.** In `convex/seance.ts:273`, sort the result with `compareSeanceDateTime` (already used at `:87`). Fixes U71. Check by hand: 14/12 08:00 is listed before 14/12 17:00 for Zoé Martin-O'Brien.
6. **Search without leaving the page.** In `app/(dashboard)/_components/search-input.tsx:34`, `window.history.replaceState(null, "", url)` instead of `router.replace(url)`; Next 15 keeps `useSearchParams` in sync with the native History API. Fixes U70. Not tested in the page. Check by hand: offline, typing in the search keeps the page and the connection banner; online, search, Back and a shared `?search=` link still work.
7. **The profile banner wraps on a phone.** In `app/(dashboard)/facturation/components/practitioner-profile-banner.tsx:21`, `className="min-w-0 flex-1 basis-60"` on the paragraph. Fixes U72. Check by hand: at 375 px the sentence takes the width and « Compléter mon profil » goes below it; at 1440 px it stays on one line.

After phase 27, rerun only the affected slices: axe on the empty billing month at 375 px, the patient list at 375 px, and the three séance dialogs.

### Better not to do

- **No component token layer** (`--button-bg` and so on), no token generator, no `sync-brand-to-tokens.cjs`: the primitives already read the semantic tokens, and the gaps came from classes that bypassed them (`docs/design-system.md`).
- **No palette or font from the plugin's `--design-system`**: its turquoise and Cormorant Garamond came from a landing-page reading of the product.
- **No dark theme.** Remove stray `dark:` classes instead (22.5).
- **No 44 px minimum on every button.** It would loosen the laptop screens, where the persona does most of the work. Phone-only fixes are in 22.2, 24.1 and 24.2.
- **No change to the agenda's grid scale** (1rem per quarter hour): positions, scrolling and the creation scroll depend on it (24.2).
- **No card layout for the patient list**, and no other chart library: hiding two columns (22.3) and fixing the numbers (24.4) are enough.
- **No custom sign-in page.** Clerk's `appearance` variables are enough (24.8).
- **No Pollorga logo on the invoice or the email**, and no offline mode or service worker: a banner is enough (24.6).
- **Prompts 9 and 10** (`banner-design`, `slides`) do not change the application.

### Files shared by several steps

| File | Steps, in merge order |
|---|---|
| `app/(dashboard)/_components/seance.tsx` | 22.2, 23.3, 24.3 |
| `app/(dashboard)/_components/agenda.tsx` | 22.2, 24.1, 24.7 |
| `app/(dashboard)/_components/day.tsx` | 22.2, 24.2 |
| `app/(dashboard)/_components/patient-status.tsx`, `seance-status.tsx` | 22.3, 23.2, 23.6 |
| `app/(dashboard)/_components/patients-list.tsx` | 22.3, 24.7 |
| `components/ui/input.tsx`, `select.tsx`, `native-select.tsx`, `checkbox.tsx`, `switch.tsx` | 23.1, 23.3, 23.4 |
| `components/ui/dialog.tsx` | 23.1, 23.3, 23.7 |
| `components/ui/textarea.tsx` | 23.1 (then 23.2 removes `shadow-inset`) |
| `app/globals.css`, `tailwind.config.ts` | 23.2, 23.4 |
| `components/modals/seance-create-modal.tsx` | 23.1, 23.7 |
| `components/patient-actions.tsx` | 23.2 |
| `app/(dashboard)/_components/seance-actions.tsx` | 24.7 |
| `app/(dashboard)/facturation/page.tsx`, `lib/billing.ts` | 24.4, then 24.5 reads `toBill` |
| `app/(dashboard)/facturation/[patientId]/page.tsx` | 24.7 |
| `app/(dashboard)/patients/[patientId]/page.tsx` | 23.5, 24.7 |
| `app/(dashboard)/layout.tsx` | 24.6 |

After phase 24, run the `ux-audit` again in the same way as after phase 21, and rerun the visual audit's measurements (`.audit/evidence/2026-12-17-visual/scripts/sweep.mjs`, `measure.mjs` and `ds-states.mjs`).

### Optional, but it would make phases 3 to 6 safer

Add Vitest for the pure helpers in `lib/`: pricing, date ranges and overlap detection. It needs no browser and no Convex. This is a proposal only. No test runner exists today, and adding one is a project decision.

### Phases 28 to 33: RGPD and CNIL compliance (issue #80)

These phases close the gaps of 2.16. Phases 28 to 32 change only this repo and can ship on the current stack; phase 33 moves the app to an HDS host in the EEA and is a **prerequisite for real patient data**. Every new Convex function uses `requireUserId` and `getOwned` (`convex/lib/auth.ts`), and logs carry ids only, never patient content.

### Phase 28: Documents and configuration (no schema change)

1. **Compliance documents.** Create `docs/rgpd/` in French, each file headed « Brouillon : à valider par un juriste / DPO »: `registre-traitements.md` (processing « dossier patient, agenda, facturation »: purpose, legal basis art. 9.2.h RGPD, categories of data and of persons, recipients, retention); `sous-traitants.md` (Convex, Vercel, Clerk, Resend: location, data touched, transfer guarantees, HDS status, G1); `conservation.md` (patient record 20 years after the last séance, per the CNIL framework for practices, profession to confirm; invoices 10 years, kept by the practitioner since Pollorga does not store them; access log 1 year; account data deleted on account deletion, after an export is offered); `politique-confidentialite.md`; `notice-patient.md` (template the practitioner gives to patients); `procedure-acces-support.md` (no permanent access; ticket, practitioner consent and log entry for each access; list of the members of the Convex production deployment); `aipd.md` (skeleton of the impact assessment). Fixes G10. Check by hand: every document of the list exists and is referenced from `docs/rgpd/README.md`.
2. **MFA and session timeout.** First read the current Clerk docs (Context7): how to require a second factor for every user, how to set an inactivity timeout, and whether the session token exposes the MFA status (so Convex could refuse a session without it). Set both on the production instance, then document the settings (not the keys) in `CLAUDE.md`. If the token exposes the status, add the check in `requireUserId`. Fixes G2. Check by hand: a new account must enroll a second factor before reaching `/`; an idle session is signed out after the chosen delay.
3. **Clerk issuer from the environment.** In `convex/auth.config.js`, `domain: process.env.CLERK_JWT_ISSUER_DOMAIN`; set the variable on the dev and prod Convex deployments (`npx convex env set`) and document its name, not its value, in `CLAUDE.md`. Fixes G9. Check by hand: `npx convex dev` deploys, and signing in still loads the patients.
4. **Security headers.** In `next.config.ts`, `headers()` for every route: `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and a `Content-Security-Policy-Report-Only` that allows Clerk, the Convex URL (https and wss) and `img.clerk.com`. Switch it to `Content-Security-Policy` once a walkthrough shows no report. Fixes G8. Check by hand: `curl -I` on `npm run start` shows the headers; sign-in, agenda, billing, PDF preview and sending work with no CSP report in the console.
5. **Health data rule in `CLAUDE.md`.** Add a rule: never copy production data to dev or a preview; test data comes only from synthetic seeds; `npx convex export` of production only within the reversibility procedure (`docs/rgpd/procedure-acces-support.md`). Fixes G11.

### Phase 29: Access log

1. **`accessLogs` table.** In `convex/schema.ts`: `userId`, `actorId` (the `identity.subject` that acted), `action` (`"view" | "create" | "update" | "delete" | "export" | "send"`), `entity` (`"patient" | "seance" | "note" | "invoice" | "account"`), `entityId: v.optional(v.string())`, `at: v.number()`; indexes `by_user_at` and `by_at`. Validators in `convex/lib/accessLog.ts`, like `lib/seanceType.ts`. New table: no migration. Fixes G3 partly.
2. **Log every write.** `convex/lib/audit.ts` (no query or mutation, like `lib/auth.ts`): `logAccess(ctx, userId, action, entity, entityId?)`. Call it in the mutations of `patients.ts`, `seance.ts`, `notes.ts`, `invoices.ts` and `practitioners.ts`. Ids only. Fixes G3 partly. Check by hand: creating a patient, a séance and a note adds three rows in the dashboard, with no name or text.
3. **Log reads and sends.** Queries cannot write, so add `audit.recordView` (mutation, `getOwned` on the patient), called once on mount of `app/(dashboard)/patients/[patientId]/page.tsx` and `app/(dashboard)/facturation/[patientId]/page.tsx`. `app/api/send` and `app/api/generate-invoice` record `send` and `export` through `audit.recordSend` / `audit.recordExport` after their own checks. Fixes G3 partly. Check by hand: opening a patient adds one `view`; sending an invoice adds one `send`; another account's patient id is refused.
4. **No way to alter the log.** No public function updates or deletes `accessLogs`; only the internal purge of 32.1 deletes rows. Say so in a comment on the table. Phase 33 ships the log to write-once storage.
5. **« Journal d'accès » in Settings.** A paginated query `audit.list` (own `userId` only, newest first, through `by_user_at`) and a section in `app/(dashboard)/settings/page.tsx`: date, action, entity, patient name resolved at read time (« Patient supprimé » when absent). Fixes G3. Check by hand: the section lists the actions above; « Audit B » sees none of « Audit A »'s rows.

### Phase 30: Patient rights and minimisation

1. **Patient export.** `exports.patient` (query, `getOwned`): the patient, the séances, the notes (decrypted after phase 31) and the invoice numbers. On the patient page, « Exporter les données » downloads `patient-<nom>-<date>.json` and calls `audit.recordExport`. Fixes G4 partly. Check by hand: the file holds every séance and note of the patient; another account's id is refused.
2. **Account export.** `exports.account`: profile, patients, séances, notes and invoices of the account, from Settings, logged `export` on `account`. Read the Convex limits on documents read per query first; if a large account (« Audit A », 503 patients) exceeds them, page through the tables. Fixes G4. Check by hand: « Audit A »'s export completes and its counts match the lists.
3. **Account deletion.** In Settings, « Supprimer mon compte et mes données »: a confirmation dialog that offers the export first and says invoices must be kept 10 years by the practitioner. An internal mutation deletes every document of the `userId` in every table, in batches (scheduled when a batch is full); then a new route `app/api/account/delete` (`auth()`, then deletes the Clerk user through the Clerk backend client, API to check in the docs). Keep the order: data first, Clerk user last. Fixes G7 partly. Check by hand: after deleting a test account, no table holds a document with its `userId`, and the user is gone from Clerk.
4. **Optional date of birth.** `DoB: v.optional(v.string())` in `convex/schema.ts`; in `convex/patients.ts`, `assertValidDoB` runs only when a value is given and an emptied field removes it; the form no longer requires it, and the patient page shows nothing when it is absent. Widening the type: existing documents stay valid, no migration (as for `practitioners.siret`). Fixes G6. Check by hand: a patient without a date of birth can be created and edited; existing patients are unchanged.
5. **Public privacy page.** `app/confidentialite/page.tsx` renders the policy of 28.1; add `/confidentialite` to `createRouteMatcher` in `middleware.ts`; link it from the sign-in page and the sidebar. Check by hand: signed out, `/confidentialite` opens without a redirect.

### Phase 31: Note encryption

1. **Encryption helper.** `convex/lib/crypto.ts`, without imports: `encryptNote(text)` and `decryptNote({ ciphertext, iv, keyVersion })`, AES-256-GCM through Web Crypto (available in the default Convex runtime), key `NOTES_ENCRYPTION_KEY` (Convex env var, 32 bytes in base64, documented in `CLAUDE.md` without its value). A missing key throws. Fixes G5 partly.
2. **Schema, first step.** In `notes`, add `ciphertext`, `iv` and `keyVersion` as optional and make `text` optional. `notes.add` and `notes.update` write only the encrypted fields; `get_patient_notes`, `convex/lib/seanceNote.ts` and the exports decrypt, and fall back to `text` for notes not yet migrated. Check by hand: a new note shows only `ciphertext` in the dashboard and reads normally in the app.
3. **Migration.** `convex/migrateNoteEncryption.ts`, as `migrateSeanceDuration.ts`: `auditNoteEncryption` (internalQuery, counts plain-text notes) and `backfillNoteEncryption` (internalMutation, in batches, encrypts and removes `text`). Run it on dev, then on prod. Check by hand: the audit reports 0 plain-text notes, and every note still reads the same.
4. **Schema, second step.** Once the audit reports 0 on prod: `ciphertext`, `iv` and `keyVersion` required, `text` removed, and the fallback deleted. Fixes G5.
5. **Key procedure.** In `docs/rgpd/procedure-acces-support.md`: where the key is backed up outside Convex, who holds it, and how to rotate it (new `keyVersion`, backfill, then remove the old key). Notes are not searched (`convex/lib/search.ts` covers patients only), so search is unaffected.

### Phase 32: Retention

1. **Log purge.** `convex/crons.ts`, a daily job that calls `internal.audit.purgeOldLogs`: deletes the rows older than one year through `by_at`, in batches, rescheduling itself while rows remain. Fixes G7. Check by hand: with a row dated 13 months ago (dev only), the run deletes it and keeps the others.
2. **Patient deletion wording.** No automatic purge of patient records: the practitioner is the controller. The patient deletion dialog says that the deletion is final and reminds them of the retention period (`docs/rgpd/conservation.md`).

### Phase 33: HDS hosting (separate project, before real patient data)

These steps need choices outside the repo (host, contracts). Write a dedicated plan once the host is chosen. Fixes G1.

1. **Host.** Choose a host on the official HDS certificate list (esante.gouv.fr), in the EEA, whose certified scope covers every service used (compute, database, backups).
2. **Convex.** Self-host the open-source Convex backend (Docker image and Postgres, see the `self-hosted` docs of `convex-backend`) at that host, backups included; move the data with `npx convex export` and `npx convex import`, under the procedure of 28.1.
3. **Next.js.** Deploy the app at the same host. Off Vercel, the PDF route needs `puppeteer` or a system Chromium (rule 6 of `CLAUDE.md`); keep the `VERCEL` branch only for previews without data.
4. **Email.** Replace Resend with a provider hosted in the EU, and keep error monitoring and logs in the EU.
5. **Authentication.** Clerk holds only practitioner identities: decide to keep it (with a DPA) or replace it; target Pro Santé Connect (e-CPS) for health professionals.
6. **Contracts and log storage.** Signed DPA with each sub-processor, `docs/rgpd/sous-traitants.md` updated, access log copied to write-once storage.

### Phases 34 to 37: visual consistency after F1 to F4

These phases fix the findings of 2.17: quick wins first, then the app shell and navigation, then shared components, then the screens. None of them changes the schema or adds a dependency.

Every step follows `CLAUDE.md`, `front-conventions`, `docs/brand-guidelines.md` and `docs/design-system.md`. Primitives in `components/ui/` are extended, not duplicated; tokens stay in `app/globals.css` and `tailwind.config.ts`. PRs that change the look include before and after screenshots at 375 and 1440 px (and 768 px when the step names it), with test data only.

One step needs a decision before it starts: **37.6** (the colour of « suivi »). The bottom-bar choice of 35.2 was made on 2026-12-22: a labelled « Paramètres » link replaces the avatar.

### Phase 34: Quick wins

Six independent steps, each a few lines.

1. **Home fits a phone.** In `app/(dashboard)/_components/today-overview.tsx:34`, `grid grid-cols-1 gap-4 lg:grid-cols-3` (`grid-cols-1` is `minmax(0, 1fr)`, so the `truncate` on the name takes effect). Fixes A2. Check by hand: at 375 px with a patient named « Maëlle de La Rochefoucauld-Montbazon » today, the name is truncated, the page does not scroll sideways and « Voir l'agenda » is on screen.
2. **Tariff actions on a phone.** In `app/(dashboard)/settings/components/tariffs-settings.tsx:123-150`, « Catégorie » and « Durée » heads and cells in `hidden sm:table-cell`; below `sm`, append the duration to the type cell (« Suivi 30 min »). Card of `settings/page.tsx:288` in `p-4 sm:p-6`. Fixes A4. Check by hand: at 375 px every row shows its prices and its two buttons without sideways scrolling; at 1440 px the table is unchanged.
3. **Patient list at 768 px.** In `app/(dashboard)/_components/patients-list.tsx:84-86,100-104`, the e-mail head and cell in `hidden lg:table-cell` (status and last séance stay at `md`); `whitespace-nowrap` on the heads. Fixes A10. Check by hand: at 768 px every row is one line high; at 1440 px the e-mail column is back.
4. **Patient page padding on a phone.** In `app/(dashboard)/patients/[patientId]/page.tsx`, `px-4 py-6 md:p-8` on the grid (`:144`) and `p-5 md:p-8` on the card (`:154`), and `min-w-0` on the grid. Fixes A14 (35.1 then removes the grid's own scroller). Check by hand: at 375 px no sideways scrollbar, « Rappels de séance par e-mail » on one line beside its switch.
5. **Menus clear of the bottom bar, one icon style.** `collisionPadding={{ bottom: 72 }}` (bar height plus 8 px) on the `DropdownMenuContent` of `app/(dashboard)/_components/seance-actions.tsx:180` and `components/patient-actions.tsx:72`. In `patient-actions.tsx:93`, replace the `Dot` icon of « Statut du suivi » with a 16 px lucide icon like its siblings (check the name exists in the installed `lucide-react`). Fixes A19 and A20. Check by hand: at 375 px, the menu of a séance at 16:00 ends above the bottom bar, scrolling if needed; at 1440 px menus open as before.
6. **Billing ring in the badge colours.** In `app/(dashboard)/facturation/page.tsx:31-51`, follow the charter (§2: gold waits for the practitioner, blue is in progress, green is done): « À facturer » `--chart-2` (gold), « Facturées, en attente » `--chart-1` (blue), « Payées » `--chart-4` (green); align `LEGEND_DOT_CLASS`; the track stays `muted`. Fixes A16. Check by hand: with 18 séances to bill out of 20, most of the ring is gold and the legend dots match the segments.

### Phase 35: Shell and navigation

35.1 goes first, then 35.3. 35.2 is independent. 35.4 comes after 35.3 (it uses `PageContainer`).

1. **One scroll container.** In `app/(dashboard)/layout.tsx:14-26`, `main` in `h-dvh overflow-hidden`, and the wrapper of `AuthContent` in `min-h-0 flex-1 overflow-y-auto print:overflow-visible`, so only the content scrolls and the sidebar stays. Remove the scrollers that become redundant (patient page grid, `patients/[patientId]/page.tsx:144`); keep the agenda's and the patient list's, which fill the height. Fixes A1. Check by hand: at 1440 px, at the bottom of `/settings`, `/facturation` and `/rapports`, the sidebar is fully visible; going from a scrolled `/settings` to `/patients` lands at the top; the agenda prints as before; at 375 px the bottom bar still covers nothing.
2. **Bottom bar with a « Paramètres » link.** In `app/(dashboard)/_components/mobile-nav.tsx`, remove the `UserButton` and add `{ label: "Paramètres", href: "/settings", icon: SettingsIcon }` as a sixth labelled link in the same style (`isNavActive` already handles it). In `app/(dashboard)/settings/page.tsx`, add a « Compte » section with `<UserButton showName />` (sign-out and Clerk profile), shown at every width. Fixes A5 and the bar shift of A11. Check by hand: at 375 px the six labels fit on one line and each link is at least 44 px high; nothing moves while the page loads; signing out works from Settings at 375 and 1440 px.
3. **One page container and one header.** Add `components/layout/page-container.tsx`: `mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:p-8`, with a `fill` variant (`h-full min-h-0`) for Agenda and Patients. Use it on every dashboard page, `error.tsx` and the not-found state included, and use `PageHeader` everywhere:
   - Home: title « Bienvenue sur Pollorga » at 24 px, `TodayLabel` as the description (`app/(dashboard)/page.tsx:35-42`).
   - Agenda: `PageHeader` with the month as title and the arrows, « Aujourd'hui » and « Ajouter une séance » as actions (`agenda.tsx:279-285`); keep the phone layout of 24.1.
   - Patient page: back link above the header, outside the card; name and age as the `h1` (`patients/[patientId]/page.tsx:144-160`).
   - Billing for one patient: title « Facturation de Prénom Nom », the patient picker as an action.
   - `components/layout/page-header.tsx:15`: below `sm`, actions in `w-full` and their children full width, so phone toolbars line up (A21).
   - Fixes A8 and A21. Check by hand: rerun `.audit/evidence/2026-12-22-visual/scripts/sweep.mjs`; the `h1` has the same x and y on every page at 375 and at 1440 px, side padding is 16 px at 375 px everywhere, and toolbar controls share the full width on a phone.
4. **Loading shows the page's shape.** In `app/(dashboard)/_components/auth-content.tsx:15-24`, render under `AuthLoading` a `PageContainer` with a header skeleton (`Skeleton` for the title and the description) and three block skeletons, instead of the centred spinner. Fixes A11. Check by hand: with the network throttled in DevTools, every route shows the skeleton header, then its content in place, with no jump of the header or of the bottom bar.

### Phase 36: Shared components

The five steps are independent; 36.2 comes after 35.3.

1. **One segmented control.** Add `components/ui/segmented-control.tsx`: links with `href` and `aria-current`, in the style of the Patients tabs (navy active, `p-1`, 40 px high, 14 px text). Use it in `app/(dashboard)/patients/components/patients-view.tsx:25-42` and `app/(dashboard)/facturation/page.tsx:149-175` (links to `?view=impayes`, keeping `month`). On Billing, place it below the header, as on Patients, so it does not move when the month navigator disappears. Fixes A9. Check by hand: switching between « Par mois » and « Impayés » leaves the control in place; both pages render it the same way; Back returns to the previous view.
2. **One empty state.** Add `components/ui/empty-state.tsx`: `icon` (lucide) or `illustration`, `title`, `description`, optional `action`, sizes `page` and `card`. Use it in `empty-patients.tsx`, `no-patients-found.tsx`, `patients/components/waitlist-list.tsx:37`, `facturation/components/unpaid-list.tsx`, `components/not-found-state.tsx` and `app/(dashboard)/error.tsx:25-32` (« Réessayer » as the action). Billing, empty month: one card with the sentence, no ring and no table (`facturation/page.tsx:220-252,312-317`). Reports, empty year: hide the monthly table. Fixes A12, A23, A25 and the empty part of A24. Check by hand: on the empty account, `/patients`, the waitlist, « Impayés », an empty month, an empty year, `/patients/abc` and `/nope` share one look; the empty month says its sentence once.
3. **Dialogs end the same way.** As decided in 23.7, « Annuler » is a link: give `AlertDialogCancel` in `components/ui/alert-dialog.tsx:113-126` `buttonVariants({ variant: "link" })` (deletion and « Séance écourtée ? » dialogs). Wrap the title of `components/modals/patient-create-modal.tsx` in `DialogHeader`. « Fermer » in the payment dialog stays: it closes, it does not cancel. Fixes A13. Check by hand: at 375 and 1440 px, the patient, séance, note, deletion and split dialogs end with the main action then « Annuler » as a link, and their titles align the same way.
4. **One title size per level.** Section titles of cards are `h2` in `text-base font-semibold`: the chart cards of Billing and Reports (today `CardTitle`), the sections of Settings and of the patient page (18 to 16 px), and « Envoyer un e-mail personnalisé » (weight 600). `CardTitle` stays the label of the figure cards. Fixes A18. Check by hand: every page has one `h1` and its section titles are `h2` of the same size.
5. **Day, month and year on one row.** In `components/date-select.tsx:118-140`, `grid grid-cols-[4.5rem_1fr_5.5rem] gap-2` instead of `flex flex-wrap` and fixed widths. Part of A17; it also changes the séance, patient and payment dialogs and the closures form. Check by hand: at 375 px the three lists sit on one row in each of these places; at 1440 px nothing wraps.

### Phase 37: Screens

37.2 then 37.3 (same file). 37.6 waits for its decision. The others are independent.

1. **Billing table on a phone.** In `app/(dashboard)/facturation/page.tsx:322-395`, « Méthode » in `hidden lg:table-cell` (the « Payé » column already shows a dash for direct payment), « Séances » in `hidden sm:table-cell`, `whitespace-nowrap` on « Méthode ». If 375 px still overflows, show « Partiel » instead of « Partiellement payé » below `sm` (the `aria-label` keeps the full label). Fixes A3. Check by hand: at 375 and 768 px, patient, payment badge and total show for every row without sideways scrolling; at 1440 px « Paiement direct » is on one line.
2. **The agenda opens on the day's first séance.** In `app/(dashboard)/_components/agenda.tsx:216-232`, when the shown range contains today, scroll to the higher of « now minus `SCROLL_LEAD_MINUTES` » and « today's first séance minus `SCROLL_MARGIN_MINUTES` » (the week's séances are already loaded); otherwise keep today's behaviour. Fixes A6. Check by hand: with séances at 08:30 and 11:00, opened at 13:40, 08:30 is visible just below the header with no cut block, at 375 and 1440 px; on an empty day the agenda opens as before.
3. **Day view up to the tablet.** In `agenda.tsx:34`, `PHONE_QUERY = "(max-width: 1023.98px)"`: below `lg` the agenda shows one day, with the menu side, header and half-hour slots of 22.2, 24.1 and 24.2. Fixes A7. Check by hand: at 768 px one day with readable names, the day arrows move by one day; at 1024 and 1440 px the week is unchanged.
4. **Billing for one patient.** In `app/(dashboard)/facturation/[patientId]/page.tsx:401-545`: « Prévisualiser la facture » is the `default` (navy) button until a preview exists; then « Envoyer par e-mail » is `default` and « Prévisualiser » `outline`. The patient picker reads « Prénom Nom ». In `facturation/components/seance-table.tsx:41-75`, a visual `Checkbox` (`aria-hidden`; the row button keeps `aria-pressed`) at the start of each billable row. Fixes A15. Check by hand: at each stage one navy button only; selecting by click and by keyboard works as before; the picker and the title show « Chloé N'Diaye ».
5. **Settings in one column width.** In `app/(dashboard)/settings/page.tsx:253-293`, every card in `max-w-4xl`; title « Profil » on the first card; labels of `:96` in `text-sm`; example placeholders prefixed « Ex. : » here and in `components/patient-form.tsx`; in `settings/components/tariffs-settings.tsx:290` hide the native `datalist` indicator and show a `ChevronDown` like the other lists. Fixes the rest of A17. Check by hand: at 1440 px the card edges line up; with an empty profile, every field reads as empty; at 375 px the form is unchanged otherwise.
6. **Séance colours and block spacing (decision).** Proposed: the « suivi » dot in navy (`bg-primary`) in `today-overview.tsx:71-76`, `facturation/components/seance-table.tsx:54` and `patients/components/patient-seances.tsx`, to match the agenda blocks; in `app/(dashboard)/_components/seance.tsx`, the same line spacing at every duration, content aligned to the top. Alternative: light gold blocks for « suivi » in the agenda. Fixes A22. Check by hand: home, agenda, patient page and billing page show one colour per type; 45, 60 and 90 min blocks share the same spacing.
7. **Report cards.** In `app/(dashboard)/rapports/components/method-split.tsx`, show only the methods used, and one line for the others (« Aucun virement, espèces ni carte »). Cards of one row stretch to the same height (`rapports/page.tsx:144`; remove `self-start` from the billing chart card). Fixes the rest of A24. Check by hand: with one cheque payment, one bar and one line; the two cards of each row end at the same height.

After phase 37, rerun the visual audit's scripts (`.audit/evidence/2026-12-22-visual/scripts/sweep.mjs`, `states.mjs`, `dialogs.mjs`, `menus.mjs`) on a production build, with test data from `seed.mjs` removed afterwards by `cleanup.mjs`.

### Files shared by steps 34 to 37

| File | Steps, in merge order |
|---|---|
| `app/(dashboard)/facturation/page.tsx` | 34.6, 35.3, 36.1, 36.2, 36.4, 37.1, 37.7 |
| `app/(dashboard)/_components/agenda.tsx` | 35.3, 37.2, 37.3 |
| `app/(dashboard)/patients/[patientId]/page.tsx` | 34.4, 35.1, 35.3, 36.4 |
| `app/(dashboard)/settings/page.tsx` | 34.2, 35.2, 35.3, 36.4, 37.5 |
| `app/(dashboard)/settings/components/tariffs-settings.tsx` | 34.2, 37.5 |
| `app/(dashboard)/facturation/[patientId]/page.tsx` | 35.3, 36.4, 37.4 |
| `app/(dashboard)/rapports/page.tsx` | 35.3, 36.2, 36.4, 37.7 |
| `app/(dashboard)/layout.tsx`, `_components/auth-content.tsx` | 35.1, 35.4 |
| `components/patient-actions.tsx` | 34.5 |
| `app/(dashboard)/_components/today-overview.tsx` | 34.1, 37.6 |
| `app/(dashboard)/facturation/components/seance-table.tsx` | 37.4, 37.6 |

### Better not to do (phases 34 to 37)

- **No skeleton per page** under `AuthLoading`: one generic header and blocks are enough (35.4).
- **No three-day view and no hidden weekends** in the agenda: the day view below `lg` is enough (37.3).
- **No card layout for tables on a phone**: hiding columns is enough (34.2, 34.3, 37.1).

## 4. Suggested order and parallelism

- Phase 1 goes first and in full. Steps 1.2 to 1.6 can be done in parallel after 1.1.
- Phase 2.1 is small and protects everything that follows, so do it early.
- Phases 3 and 4 can run in parallel once phase 2.2 is merged.
- Phase 5 depends on decisions such as B1 and the existing data values, so plan it on its own.
- Phases 6 and 7 can be done whenever there is time.
- Phase 8 comes last. Step 8.1 goes first, 8.2 and 8.3 are merged one after the other, and 8.6 comes after 8.5.
- Phase 9 fixes the agenda layout issues #57 to #59. Its two steps are independent and can run in parallel.
- Phase 10 comes next: it fixes the UX audit's top 5, and none of its steps changes the schema. Its steps can run in parallel, but steps that touch the same billing page are merged one after the other (see the phase intro).
- Phase 11 comes after 10.8. 11.1, 11.2 and 11.3 go in that order, and 11.4 to 11.6 are independent.
- Phase 12 goes in order, and 12.3 comes after 10.3. It is independent of phase 11.
- Phase 13 can be done whenever there is time. 13.5 waits for the assets.
- Phase 14 comes next: it clears the hard gates of the 2026-12-14 `ux-audit`. Its three steps are independent.
- Phase 15 can run in parallel with phase 14. Merge 15.8 and 15.9 one after the other.
- Phase 16 goes in order. 16.3 comes after 15.9, because both edit `invoice-template.ts`.
- Phase 17 can be done whenever there is time. 17.4 is a manual step.
- Phase 18 comes next: 18.1 to 18.3 clear the hard gates of the re-audit after phase 17. Its five steps are independent.
- Phase 19 comes next: 19.1 to 19.3 clear the hard gates of the `ux-audit` after phase 18. Its five steps are independent. 19.2 and 19.5 both edit `seance-create-modal.tsx`, so merge them one after the other.
- Phase 20 comes next: 20.1 clears the hard gate of the `ux-audit` after phase 19. 20.2 and 20.3 come after 20.1 (20.2 edits the same page, 20.3 uses its primitive). 20.4 is independent.
- Phase 21 comes next: 21.1 and 21.2 clear the hard gates of the `ux-audit` after phase 20. 21.2 and 21.3 edit the same page, so merge them in that order. 21.1, 21.4 and 21.5 are independent.
- Phase 22 comes next. Its five steps are independent and can run in parallel.
- Phase 23 starts with 23.1, then 23.2 and 23.3 in that order. 23.4 waits for the decision on `--input` and comes after 23.3. 23.5, 23.6 and 23.7 can follow in parallel, 23.6 after 23.2 (it uses `text-gold-foreground`) and 23.7 after 23.3.
- Phase 24 can start after 23.3. 24.1 then 24.2; 24.3 after 22.2 and 23.3; 24.5 after 24.4; 24.6 and 24.8 are independent; 24.7 goes last.
- Phase 25 can run in parallel with phases 23 and 24: it touches only `app/api/`.
- Phase 26 waits for prompt 5 and your choice of logo.
- See « Files shared by several steps » under phase 26 before running steps in parallel.
- Phases 28 to 32 (RGPD, issue #80) can start now. 28.1 goes first, since later steps refer to its documents; 28.2 to 28.5 are independent. Phase 29 goes in order, and 30.1 and 30.2 come after 29.3 (they log exports). 31.2 comes after 31.1, 31.3 after 31.2 is deployed, 31.4 only after the audit of 31.3 reports 0 on prod. 32.1 comes after 29.1.
- Phase 33 is planned on its own once an HDS host is chosen. No real patient data before it is done.
- Phases 34 to 37 (visual audit of 2026-12-22) are independent of the RGPD phases. Phase 34's six steps can run in parallel now. Phase 35: 35.1, then 35.3; 35.2 is independent; 35.4 after 35.3. Phase 36 after 35.3, its steps in parallel. Phase 37 after phase 36: 37.2 then 37.3; 37.6 waits for its decision. See « Files shared by steps 34 to 37 » before running steps in parallel.
