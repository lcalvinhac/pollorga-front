# pollorga-front: feature proposals

Written on 2026-12-20, from `main` at `61d081a`. This document is separate from `docs/upgrade-plan.md`: that plan (phases 1 to 33) covers quality, UX and RGPD. This document covers new business features. Its phases are numbered F1 to F4 so they do not clash with the upgrade plan's numbers. No code was modified to write it.

## 1. Context

### 1.1 Who it is for

The user is a solo paramedical practitioner in private practice, such as a psychomotricien, who sees many children (`docs/brand-guidelines.md`, persona `.audit/personas/solo-practitioner.md`).

### 1.2 What comparable tools offer

These sources are third-party reviews (lonasante.com, lafabriquedunet.fr). The publishers' sites did not load for an automated reader, so check the details there.

- **Perfactive**: agenda, online booking, patient record, a waiting list, teleconsultation. Invoices are pre-filled from the agenda, and it has partial payments, credit notes, deposits and monthly batch invoicing. It costs about 19 to 29 euros a month. It does not teletransmit care sheets.
- **Docorga**: aimed at orthophonistes, psychomotriciens, ergothérapeutes and psychologues. It has agenda, online booking, patient record, secure messaging, invoicing from the agenda, unpaid-invoice tracking and SMS reminders. It also generates the CERFA forms that PCO TND units ask for, and handles fee sharing (rétrocessions and redevances) between practitioners. The core is free, and options are paid. It does not teletransmit either.

### 1.3 What Pollorga has today

- Patients: `firstName`, `lastName`, `email`, `DoB`, `status` (`pending`, `active`, `completed`) and `directPayment` (`convex/schema.ts`).
- Séances: type, duration, split (`convex/lib/split.ts`), `isBilled`, `isPayed`, weekly or biweekly recurrence at creation (`components/modals/seance-create-modal.tsx`), and overlap detection (`findOverlap`, `check_time_slot` in `convex/seance.ts`).
- Notes per séance, a week agenda (`convex/agenda.ts`), monthly billing per patient (`get_monthly_billing`), invoice numbering (`convex/invoices.ts`), a PDF made on demand and sent by Resend (`app/api/generate-invoice`, `app/api/send`), and the practitioner profile (`convex/practitioners.ts`).

### 1.4 What is missing

- **Prices are hard-coded** in `lib/pricing.ts` (`PRICES`, `NEW_PATIENT_SEANCE_COUNT`), and séance types are a closed union (`convex/lib/seanceType.ts`, which fails to compile if it drifts from `PRICES`). The app only works for one practitioner's price list.
- **No attendance status**: a cancelled or missed séance can only be deleted. Its trace is lost, and so is the option to bill a missed séance.
- **Payment is one boolean** (`isPayed`): there is no amount, method or date, no partial payment and no reminder.
- **A patient has only an email**: no phone, no legal guardian (although the patients are often children), no referring doctor and no reason for consultation.
- No appointment reminders, no revenue report or accounting export, no closed days, no waiting list, no document templates and no calendar sync.

## 2. Rules for every phase

- Every new Convex function calls `requireUserId` and, for an id passed by the client, `getOwned` (`convex/lib/auth.ts`): CLAUDE.md rule 3.
- New fields are `v.optional(...)` wherever possible, so existing documents stay valid with no migration (like `practitioners.siret`). Any other schema change gets a `convex/migrate*.ts` with an `audit*` internal query and a batched backfill, modelled on `convex/migrateSeanceDuration.ts`.
- New validators live in `convex/lib/*.ts` modules with no query or mutation, like `convex/lib/seanceType.ts`.
- UI text is in French and keeps the existing vocabulary. Components follow the `front-conventions` skill, and dates use `lib/time.ts` through `@/lib/utils`.
- Logs carry ids only: no patient name, note text, email content or PDF (CLAUDE.md rule 4).
- **RGPD.** Once phase 29 of the upgrade plan exists, every new write calls `logAccess`. Every new external service (an SMS provider, Resend called from Convex) is added to `docs/rgpd/sous-traitants.md` before it ships. Any message sent to a patient carries the minimum: date, time and practitioner, never the séance type or a note.
- **Verification for each step**: `npm run lint`, `npm run build` (which runs the typecheck), and `npx convex dev` deploys the schema. Then check by hand on dev. A second account sees none of the first account's new data. After each phase, run `ux-audit` again as after the earlier phases.

## 3. Phased plan

### Phase F1: Attendance and patient record

No migration: only optional fields.

1. **Attendance status.** `convex/lib/attendance.ts`: `ATTENDANCES = ["done", "cancelled", "missed"]`, `attendanceValidator`, `isAttendance`. Add `attendance: v.optional(attendanceValidator)` to `seances` in `convex/schema.ts`. An absent value means "planned or done". Add a `set_attendance` mutation in `convex/seance.ts` (`getOwned`, value or `undefined` to clear). For a split séance (`splitTwinId`), decide whether the status applies to both halves. Proposal: yes, because a cancellation covers the whole séance. Check by hand: marking a séance « Annulée » keeps it in the agenda, and clearing it restores it.
2. **Attendance in the UI and in billing.** In `app/(dashboard)/_components/seance-actions.tsx`, add « Marquer annulée » and « Absence non excusée » (and « Rétablir »). In `seance.tsx`, show a cancelled séance struck through and muted, and a missed one with a badge (tokens only, `docs/design-system.md`). A cancelled séance frees its slot: `findOverlap` ignores it. In `get_monthly_billing` (`convex/seance.ts`), cancelled séances are not billed. Missed séances are billed only if a new practitioner setting is on: `billMissedSeances: v.optional(v.boolean())` on `practitioners`, off by default, with a switch in `app/(dashboard)/settings/page.tsx`. `getNewPatientSeanceIds` skips cancelled séances. `lib/billing.ts` and the invoice (`app/api/generate-invoice/invoice-template.ts`) label a billed missed séance « Absence non excusée ». Check by hand: a cancelled séance disappears from the month total and the PDF; a missed one follows the setting; another séance can be booked on a cancelled slot.
3. **Patient record fields.** Add optional fields to `patients` in `convex/schema.ts`: `phone`, `address`, `guardian: v.optional(v.object({ name, relation, email?, phone? }))`, `referrer` (prescribing doctor), and `reason` (reason for consultation, short text). Validate them in `convex/lib/patientValidation.ts` (length with `PATIENT_TEXT_MAX_LENGTH`, email with `EMAIL_PATTERN`, a loose French phone format), and accept them in `patients.create` and `patients.update`. An emptied field is removed from the document. Add a « Responsable légal » section, collapsed by default and opened automatically when the date of birth gives an age under 18, in `components/modals/patient-create-modal.tsx` and in the edit form of `app/(dashboard)/patients/[patientId]/page.tsx`. Show the fields in the record's information block. `reason` and `referrer` are health data: never in a log or an email. Check by hand: an existing patient is unchanged; a patient with a guardian saves and shows it.
4. **Invoice recipient.** In `app/api/send/route.ts`, send to `guardian.email` when it is set, otherwise to `patient.email`, validated with `EMAIL_PATTERN`. Show the chosen address in the send confirmation on `app/(dashboard)/facturation/[patientId]/page.tsx` (« Envoyer à … »). The invoice PDF names the guardian as the payer and the child as the patient. Check by hand: the confirmation shows the guardian's address, and the email arrives there.

### Phase F2: Configurable prices and séance types

Read the `rdv-flow` skill first. This phase needs migrations.

1. **`tariffs` table.** In `convex/schema.ts`: `userId`, `type` (label), `duration: v.optional(v.number())` (absent for a fixed price, like Bilan), `priceNew: v.number()`, `priceRegular: v.number()`, `archived: v.optional(v.boolean())`, and an index `by_user`. Add `newPatientSeanceCount: v.optional(v.number())` on `practitioners` (default `NEW_PATIENT_SEANCE_COUNT`). Write `convex/migrateTariffs.ts`: `auditTariffs` (accounts with no rows) and `backfillTariffs`, which writes the current `PRICES` for each account that has patients. Check by hand: after the backfill, each account has 4 rows (Bilan, Bilan d'évolution, Suivi 30, Suivi 45) with today's prices.
2. **Prices read from the table.** `getSeancePrice(tariffs, type, duration, isNew)` in `lib/pricing.ts` takes the list. `PRICES` stays only as the seed data and the default for a new account. `get_monthly_billing` reads the account's tariffs once per call. `app/api/generate-invoice` gets them from Convex with the rest of the invoice data, so the PDF and the billing page cannot disagree. An archived tariff still prices old séances. A séance with no tariff shows « Tarif manquant » instead of 0 €. Check by hand: changing a price changes the billing total and the next PDF; an invoice already sent does not change, since its PDF is not stored.
3. **« Tarifs » section in Settings.** In `app/(dashboard)/settings/page.tsx`: a table of type, duration, new-patient price, regular price, and an archive action. Add a type with one or more durations, and set the number of séances billed at the new-patient price. Add mutations `tariffs.list`, `tariffs.upsert` and `tariffs.archive` in a new `convex/tariffs.ts`. A tariff in use is archived, never deleted. Check by hand: add « Séance de groupe, 60 min », book one, and bill it.
4. **Open séance types.** `seances.type` moves from the union to `v.string()`, checked in `seance.create` and `seance.update` against the account's tariffs that are not archived. Do it in two steps, like phase 31 of the upgrade plan: first widen the validator (every existing value stays valid), then remove the compile-time checks (`SeanceTypeMatchesPrices` in `convex/lib/seanceType.ts`, the `SUIVI_DURATIONS` check in `lib/seance.ts`). `seance-create-modal.tsx` builds its type and duration lists from the tariffs. `isBilanType` (`lib/seance.ts`), which sets the agenda colour, becomes a `category: "bilan" | "suivi"` field on the tariff. Check by hand: the 3 historical types still show and bill the same; a new type appears in the booking dialog and in the agenda with its colour.

### Phase F3: Payments and reports

Depends on F1.2: cancelled séances are not owed.

1. **`payments` table.** In `convex/schema.ts`: `userId`, `patientId`, `invoiceId: v.optional(v.id("invoices"))`, `seanceIds: v.array(v.id("seances"))`, `amount`, `method` (`"cheque" | "virement" | "especes" | "cb"`, validator in `convex/lib/paymentMethod.ts`), `date`, and indexes `by_user_date` and `by_user_patient`. Add a `payments.record` mutation, which sets `isPayed` on the séances covered once their total is reached, and `payments.remove`, which reverts them. The existing « payé » toggle on `app/(dashboard)/facturation/page.tsx` opens a small dialog (amount pre-filled, method, date) instead of flipping the boolean. `isPayed` stays in the schema, so no migration: old séances without a payment row keep their value. Check by hand: a partial payment leaves the month « partiellement payé »; the rest completes it.
2. **Unpaid list and reminder.** Add a « Impayés » filter on `app/(dashboard)/facturation/page.tsx`: billed and not paid, sorted by age, with the invoice number (`convex/invoices.ts`). « Relancer » sends a reminder email through `app/api/send` with a new `reminder` mode and a template next to `app/api/send/email-template.tsx`: amount, invoice number and month, nothing else about the care. It goes to the guardian if one is set (F1.4). Store `lastReminderAt` on the invoice (optional field). Check by hand: the reminder arrives, and the list shows « Relancé le … ».
3. **Revenue page and CSV export.** Add a « Rapports » page (`app/(dashboard)/rapports/page.tsx`, linked in `org-sidebar.tsx` and `mobile-nav.tsx`). It shows revenue by month for the chosen year, billed against collected, with recharts (read the `dataviz` skill first), the payment-method split and the absence rate (F1). Add a query `reports.year` (own `userId` only). « Exporter le livre des recettes (CSV) » downloads one row per payment (date, patient name, invoice number, amount, method) for the 2035 return or the accountant. Check the Convex read limits on a large account (« Audit A ») and page through the data if needed. Check by hand: the year total matches the sum of the months on the billing page; the CSV opens in a spreadsheet with French number formatting.
4. **Annual payment certificate.** From the patient record, « Attestation de paiement » for a chosen year lists the paid séances (date, amount) and the total, signed with the practitioner's identity. Patients send it to their mutuelle. Generate it like the invoice: a template next to `app/api/generate-invoice/invoice-template.ts` and a PDF through `app/api/generate-pdf` (keep the `process.env.VERCEL` branch, CLAUDE.md rule 6). Check by hand: the total matches the year's payments for that patient.

### Phase F4: Reminders and agenda

1. **Email reminders before a séance.** `convex/crons.ts` runs an hourly job that calls an internal action. The action finds the séances due 24 h later (not cancelled) and sends one email each through Resend. That means calling Resend from Convex: `RESEND_API_KEY` becomes a Convex env var too (`npx convex env set`), documented in `CLAUDE.md` without its value. Store `reminderSentAt` on the séance to avoid duplicates. Add a per-patient opt-out (`reminders: v.optional(v.boolean())`) and a global switch in Settings, off by default. The email has the date, time, practitioner name and address, and « En cas d'empêchement, merci de prévenir au … » (the practitioner's contact email): no séance type. Before shipping, update `docs/rgpd/sous-traitants.md` and the patient notice. SMS comes later, through an EU provider, as a new sub-processor. Check by hand on dev: with a séance tomorrow and the switch on, one email arrives, and running the job again sends nothing.
2. **Working hours and closed days.** Add an `unavailability` table (`userId`, `from`, `to`, `label`, plus optional weekly opening hours on `practitioners`). Shade those periods in `app/(dashboard)/_components/day.tsx` without changing the grid scale (see "Better not to do" in the upgrade plan). `check_time_slot` returns a warning, not an error, when a slot falls in one; `seance-create-modal.tsx` shows it, and recurrence skips holiday dates and lists them. Manage them from Settings or from the agenda. Check by hand: a holiday week is shaded; a weekly recurrence across it skips it and says so.
3. **Waiting list.** Add `waitlist: v.optional(v.object({ since, desiredSlots: v.array(v.object({ weekday, from, to })), note? }))` on `patients`. Add a « Liste d'attente » view: a tab on `app/(dashboard)/patients/page.tsx`, filtered on `status === "pending"` with a waitlist entry, oldest first. When a séance is marked « Annulée » (F1.2), the confirmation suggests the waiting patients whose desired slots match, with « Proposer ce créneau » opening `seance-create-modal.tsx` pre-filled. Check by hand: cancelling a Tuesday 10:00 séance suggests a patient waiting for Tuesday mornings.
4. **Report templates (compte-rendu de bilan).** Add a `templates` table (`userId`, `name`, `body`) and a « Modèles » section in Settings. The body has placeholders (`{{patient.prenom}}`, `{{patient.age}}`, `{{date}}`, `{{praticien.nom}}`) filled from the record. From a Bilan séance, « Rédiger le compte-rendu » opens the note editor (`components/modals/note-modal.tsx`) on the filled template and saves it as the séance note, which phase 31 encrypts. « Exporter en PDF » goes through `app/api/generate-pdf`. Check by hand: a filled report exports with the practitioner's header; another account's templates are not visible.
5. **iCal feed.** Settings > « Synchroniser avec mon agenda » creates a random token (stored hashed on `practitioners`, revocable). `app/api/calendar/[token]/route.ts` returns the coming weeks as `text/calendar`. It must be added to `createRouteMatcher` in `middleware.ts`, because calendar apps cannot sign in. Since the URL is public, each event carries only « Séance » and the time, never the patient's name, unless the practitioner turns on an option that shows initials (warn about the risk). Rate-limit the route. Check by hand: Google Calendar subscribes to the URL and shows the séances; after « Révoquer », the URL returns 404.

## 4. To decide later

| Feature | What blocks it |
|---|---|
| Online booking by patients | A public route and anti-abuse measures. Patient identity data leaves the practitioner's hands, so it needs HDS hosting first (upgrade plan, phase 33). |
| PCO TND CERFA forms | The official forms and their versions, and whether the target professions work with PCOs. Useful mainly for psychomotriciens. |
| Shared practice (several practitioners, fee sharing) | Every table is scoped by `userId`. Sharing needs an organisation model and a review of rule 3 throughout. |
| Credit notes, and invoices over several months or per séance | `convex/invoices.ts` issues one invoice per patient and month, and the PDF is not stored. A credit note needs the original invoice's content, so PDFs or their data would have to be stored. |
| SMS reminders | A new EU sub-processor and a cost per message. Do email reminders first (F4.1). |

## 5. Order and files shared

Suggested order: F1, then F2, then F3, then F4. F1.1 to F1.4 can be split into two PRs (attendance; patient record). F3 depends on F1.2. F4.3 depends on F1.2. F2 and F3 both change `get_monthly_billing`, so do not run them in parallel.

| File | Steps, in merge order |
|---|---|
| `convex/schema.ts` | F1.1, F1.2, F1.3, F2.1, F2.4, F3.1, F3.2, F4.1, F4.2, F4.3, F4.4, F4.5 |
| `convex/seance.ts` (`get_monthly_billing`, `findOverlap`, `check_time_slot`) | F1.1, F1.2, F2.2, F2.4, F3.1, F4.2 |
| `lib/pricing.ts`, `lib/billing.ts`, `lib/seance.ts` | F1.2, F2.2, F2.4, F3.1 |
| `app/api/generate-invoice/invoice-template.ts` | F1.2, F1.4, F2.2 |
| `app/api/send/route.ts`, `email-template.tsx` | F1.4, F3.2 |
| `app/(dashboard)/settings/page.tsx` | F1.2, F2.3, F4.1, F4.2, F4.4, F4.5 |
| `app/(dashboard)/facturation/page.tsx` | F3.1, F3.2 |
| `app/(dashboard)/_components/seance-actions.tsx`, `seance.tsx` | F1.2 |
| `components/modals/seance-create-modal.tsx` | F2.4, F4.2, F4.3 |
| `components/modals/patient-create-modal.tsx`, `patients/[patientId]/page.tsx` | F1.3, F3.4 |
| `middleware.ts` | F4.5 |

Sources for 1.2: [lonasante.com, Perfactive](https://www.lonasante.com/perfactive/), [lonasante.com, Docorga](https://www.lonasante.com/docorga/), [lafabriquedunet.fr, Docorga](https://www.lafabriquedunet.fr/logiciel/docorga).
