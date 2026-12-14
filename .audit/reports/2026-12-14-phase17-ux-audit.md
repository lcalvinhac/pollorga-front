# UX audit: pollorga-front, 2026-12-14 (after phases 14 to 17)

Persona (locked): `solo-practitioner` (`.audit/personas/solo-practitioner.md`). A self-employed health practitioner with medium tech comfort and little time. Uses the app between séances on a 1280-1440 px laptop and checks the agenda on a 375 px phone. Worried about invoicing mistakes and patient confidentiality.

Target: `http://localhost:3000`, production build (`next start`) of `main` at `7d31183` (after step 17.3), with the Convex dev deployment. Accounts: the same Clerk test users as the earlier run, "Audit A" and "Audit B", whose sessions were still valid.

Browser tool: Puppeteer's Chrome 139, headless, over the DevTools protocol, with one profile per account (Playwright MCP still looks for Google Chrome at `/opt/google/chrome/chrome`). A recorder process logged every console warning and error, every failed request and every response >= 400 to `.audit/evidence/2026-12-14-phase17/`.

Allowlist: `.audit/config.yml`, unchanged.

New in this run: axe-core also ran with each dialog and menu open, not only on the routes. That is where every new gate failure comes from.

```
═══════════════════════════════════════════════════════════
VERDICT: Fail

Persona: solo-practitioner
Surfaces audited: 8 / 8 routes (/, /agenda, /patients, /patients/:id, /facturation,
  /facturation/:id, /settings, unknown route), plus malformed and cross-account ids,
  and 8 overlays (séance, patient, move, split, note, time picker, row menu, séance menu)
Interaction Manifest: complete (126 entries, see .audit/evidence/2026-12-14-phase17/manifest.jsonl)

Hard Gates: console errors [0 reportable] (10 raw, all caused by the audit's own probes),
  warnings [0 reportable] (102 allowlisted: Clerk dev keys), network 5xx [0],
  403/404 auth [0 organic], layout-collapse [0],
  axe Critical [1 overlay: séance and split dialogs (U44)],
  axe Serious [2: status submenu contrast (U45), open menus aria-hidden-focus (U46)]
  On the 8 routes alone, at 1440 and 375: axe Critical 0, Serious 0.
Performance (on /agenda, 3 cold loads, unthrottled): LCP 1.99-2.04 s / CLS 0.001-0.004 /
  INP 72-96 ms. Thresholds 4.0 s / 0.25 / 500 ms: green.

Findings (after self-critique):
  Critical: 1    High: 2 (gate-driven)    Medium: 1    Low: 3

Self-critique pass (sub-agent): Drafted 10  Kept 7  Generic 2  Duplicate 1
  (the split-dialog violation was merged into U44)

Time per phase: Phase 3 ~17 m (16:10-16:27 UTC) / Total ~25 m of browser time
Manifest plausibility: 126 entries, median gap 3.3 s, span 16.8 m, 113 screenshots
  (14 per route), every route's console read through the recorder

TOP 5 (ranked by impact × ease):
  1. U44 Unlabelled controls in the séance dialogs. Five id/htmlFor pairs clear the only
     Critical gate, and clicking "Récurrence ?" will then tick the box.
  2. U45 Green badge contrast. One token value (--success 34% -> 30% lightness) clears an axe
     gate on every "Terminé" and "Payé" badge.
  3. U47 "Nouvelle séance" on another week books today. The persona plans next week and the
     séance lands, out of sight, on the wrong day.
  4. U46 Open menus hide focusable content. One prop on two DropdownMenu roots clears a gate.
  5. U48 Leftover "!" without the French space. Five strings finish the U41 copy pass.
═══════════════════════════════════════════════════════════
```

## Status of the 2026-12-14 findings (U30 to U43)

| ID | Status | Proof |
|---|---|---|
| U30 | Fixed | With "Récurrence ?" ticked, the dialog is 16 to 641 px at 1366x657 and 16 to 651 px at 375x667, `overflow-y: auto`, and "Enregistrer" can be scrolled into view (`shots/A-21-*`, `A-22-*`) |
| U31 | Fixed | axe on `/agenda?date=2026-12-07` (Bilan block present): no `color-contrast` violation |
| U32 | Fixed | axe on `/facturation` with 3 paid séances, at 1440 and 375: no `svg-img-alt` violation |
| U33 | Fixed | "obrien", "o'brien", "ndiaye", "n'diaye", "n’diaye" and "lefevre" find their patients in the list and in the picker (25 N'Diaye) |
| U34 | Fixed | At 375 and 768 px the avatar menu lists "Paramètres", which opens `/settings` (`shots/A-32-mobile-avatar-menu.png`) |
| U35 | Fixed | On a throttled load (600 ms latency, 50 KB/s) the cards show skeletons and never "0 € encaissés" (`shots/A-30-*`, `A-31-*`) |
| U36 | Fixed | See "Invoice numbering" below |
| U37 | Fixed | "Supprimer la séance de Zoé Martin-O'Brien du 14/12/2026 à 17:00 ?", red "Supprimer" (`shots/A-24-seance-delete-dialog.png`) |
| U38 | Fixed | A 62-character last name is saved in full (length 62) |
| U39 | Fixed | February 2001 offers 28 days, April 30; changing 31 March to April clears the day and shows "Choisissez le jour" |
| U40 | Fixed | At 20:10 this week opens scrolled to the bottom (scrollTop 125 of 125); another week opens at 08:00; a séance booked at 18:30 is in view after saving |
| U41 | Fixed, with leftovers | Title "Ajouter une séance", "Séance ajoutée !", "Note ajoutée !", "Nombre de séances :" on the invoice, placeholders "Jeanne", "Dupont", "jeanne.dupont@exemple.fr", note modal "Enregistrer". Five other toasts still lack the space (U48) |
| U42 | Fixed | The picker shows "Chloé N'Diaye", as the list does |
| U43 | Fixed | `patientList.list` with now 16:45 gives "Dernier rdv." 09/12; with 17:00 it gives 14/12; "25:99" is refused |

## Invoice numbering (U36)

- Profile: a 13-digit SIRET and an 8-digit ADELI are refused under their fields, and nothing is stored. A valid SIRET, RPPS and address save with "Profil enregistré".
- Account A, Zoé, December: the preview prints "Aperçu : numéro attribué au téléchargement ou à l'envoi". The first download prints "Facture n° 2026-0001". A second download, after a reload, prints 2026-0001 again.
- Account A, Chloé N'Diaye (séance booked during the run): "Facture n° 2026-0002".
- Account B, Léa Dubois: "Facture n° 2026-0001", signed "Bruno Auditeur B", with no SIRET or RPPS line.
- The identifiers print on the invoice when they are set ("SIRET : …", "RPPS : …", the address with `<b>` escaped), and disappear once cleared.
- B's `invoices.issue` on A's patient fails with "Patient introuvable", and `/api/generate-invoice` with `issue: true` on A's patient returns 404.

## Threads walked

| Thread | Account | Result | Notes |
|---|---|---|---|
| Fill and clear the practitioner identifiers | A | Done | Inline errors, toast, invoice reflects each change |
| Create a patient | A | Done | 62-character name, 30 April 2001, Escape keeps the typed names; deleted afterwards through the row menu |
| Edit then cancel | A | Done | "Annuler" restores "Zoé" after typing "Zorro" |
| Book from a slot | A | Done | Chloé N'Diaye, 15/12 18:30, "Séance ajoutée !", block in view |
| Book with the keyboard only | A | Done, wrong day | From the week of 21/12, the dialog proposed today: the Bilan was booked on 14/12 08:00 and is not visible on the week shown (U47). The "Récurrence ?" checkbox is announced "on" (U44) |
| Write a note, see it on the patient page | A | Done | `<script>` shown as text |
| Mark paid, read the cards | A | Done | "Séances payées" 3 -> 4 -> 3 as the switch is toggled and back |
| Preview, download, number an invoice | A, B | Done | See above |
| Send an invoice | A | Confirmation only | "La facture sera envoyée à audit-a+zoe@example.com. Continuer ?"; cancelled, no email sent |
| Delete a séance, delete a patient | A | Dialogs checked; patient deleted | The séance dialog was cancelled. Deleting the test patient shows "Patient supprimé!" and a second toast, the warning "Aucun patient trouvé" (U49) |
| Cross-account access | B | Refused | 25 direct Convex calls and 3 API calls on A's ids are refused or return nothing; `/patients/<A id>`, `/facturation/<A id>` and a malformed id show "Patient introuvable"; `/nope` shows the French 404 page |

Persona's end-of-thread answer: "Invoices now carry a number and my SIRET, and I can find every patient. I nearly booked next week's bilan on the wrong day, because the form starts on today when I am looking at next week."

## Scenario battery

| # | Scenario | Result |
|---|---|---|
| 1 | First contact | B's pages show its own empty or populated state; the settings hints explain each identifier |
| 2 | Interrupted workflow | A reload keeps the agenda week (`?date=2026-12-28`). The patient draft survives Escape |
| 3 | Wrong turn | "Annuler" on the patient page, "Retour aux patients" on a missing patient |
| 4 | Returning user | A second invoice for the same month reuses its number |
| 5 | Keyboard only | Booking works end to end, but on the wrong week (U47); unnamed controls (U44) |
| 6 | Heavy data | 500 seeded patients: search "ndiaye" finds 25 in the list and in the picker |
| 7 | Destructive confidence | Séance and patient deletes name their target; send names the recipient |
| 8 | Second user | B cannot read, change or number A's data |
| 9 | Lifecycle position | A (populated, numbered invoices) and B (one patient, first invoice) |
| 10 | Round trip | Note from the agenda shows on the patient page; the paid switch updates the cards at once |
| 11 | Data seasoning | Séances in the past, today before and after now, and next week: "Dernier rdv." follows the hour (U43) |

Stress recipes run: slow network (billing skeletons), 1366x657 and 375x667 dialogs, real-flavour data (apostrophes, accents, `<b>` in an address, `<script>` in a note, 62-character name, 29 February), layout detection at 375 / 768 / 1024 / 1280 / 1440 / 1920 on all 8 routes (no overflow, no clipped text).

## Findings

### U44 (Critical, axe critical) Unlabelled controls in the séance and split dialogs
- Layer: Interaction. Surface: `/agenda`, "Nouvelle séance" (and a block's "Séance écourtée ?"), 1440x900.
- Reproduce: 1. Agenda, "Nouvelle séance". 2. Tick "Récurrence ?". 3. Run axe on the dialog.
- Observed: `button-name` on the type select, the duration select, the "Récurrence ?" checkbox and the frequency select, and `label` on the "Nombre de séances" input. A screen reader announces the checkbox as "on", and clicking the text "Récurrence ?" does nothing. The split dialog's "Durée à reporter" select has the same `button-name` violation.
- Expected: each control is named by its visible label, and clicking a label focuses or ticks its control.
- Evidence: axe output of `scripts/p11.mjs` and `scripts/p12.mjs` (in the evidence folder), `shots/A-80-axe-seance-modal.png`, `shots/A-82-S-ance-court-e-.png`.
- Location: `components/modals/seance-create-modal.tsx:295-297` (`htmlFor="type"`, no element has that id), `:311-317` (the duration label reuses `htmlFor="type"`), `:352-360`, `:364-367`, `:375-376`; `components/modals/split-seance-modal.tsx:87-89`.
- Smallest patch: give the controls `id="seance-type"`, `id="seance-duration"`, `id="recurring"`, `id="recurrence-frequency"` and `id="recurrence-count"`, with matching `htmlFor` on their labels; add a visible `<Label htmlFor="recurrence-frequency">Fréquence</Label>`; in the split dialog, `id="split-duration"` on the `SelectTrigger` and `htmlFor="split-duration"` on its label.

### U45 (High, axe serious) The green badge text fails contrast
- Layer: Visual. Surface: `/patients`, row menu, "Statut du suivi" submenu, at 1440.
- Observed: "Terminé", `text-success` (#307e59) on `bg-success-soft` (#e2f3eb) at 14 px, is 4.29:1. The same pair styles the "Terminé" patient badge and the green billing badge.
- Expected: 4.5:1 or more.
- Evidence: `shots/A-84-status-submenu.png`, axe message in `p13.mjs` output.
- Location: `app/globals.css:46` (`--success: 152 45% 34%`), used by `components/patient-actions.tsx:107`, `app/(dashboard)/_components/patient-status.tsx:16-17` and `app/(dashboard)/_components/seance-status.tsx:53`.
- Smallest patch: `--success: 152 45% 30%;` in `app/globals.css:46`. That gives 5.24:1 on `--success-soft` and 6.0:1 on white.

### U46 (High, axe serious) Open menus hide content that can still take focus
- Layer: Interaction. Surface: `/patients` row menu and `/agenda` séance menu, at 1440.
- Observed: while the menu is open, Radix puts `aria-hidden="true"` on `<main>`, the sidebar and the sidebar calendar, which still contain focusable buttons (`aria-hidden-focus`).
- Expected: no focusable element inside an `aria-hidden` subtree.
- Evidence: axe output of `p12.mjs` and `p13.mjs`.
- Location: `app/(dashboard)/_components/seance-actions.tsx:118`, `components/patient-actions.tsx:58` (`<DropdownMenu>`, modal by default).
- Smallest patch: `<DropdownMenu modal={false}>` in both files. Then check by hand that Escape and an outside click still close the menu, and that the confirm dialogs it opens still trap focus.

### U47 (Medium) "Nouvelle séance" on another week proposes today, and the new séance lands out of sight
- Layer: Feedback. Surface: `/agenda?date=2026-12-21`, 1440x900.
- Reproduce: 1. Go to next week. 2. "Nouvelle séance". 3. Pick a patient, a type and a time; keep the proposed date. 4. "Enregistrer".
- Observed: the date proposed is today (14/12). After saving, the toast says "Séance ajoutée !" but the agenda stays on the week of the 21st, so the séance is not on screen. In the run, a Bilan meant for next week was booked on 14/12 at 08:00, a time already past.
- Expected: the dialog proposes a day of the week on screen, or the agenda moves to the new séance's week after saving.
- Evidence: `shots/A-85-keyboard-booking.png`, `shots/A-error-1797265542104.png` (week of the 21st, empty); `seance.list_by_patient` shows `2026-12-14 08:00 Bilan`.
- Location: `app/(dashboard)/_components/agenda.tsx:43-50` (`nextQuarterHourSlot` always uses today), `:216-218` (`scrollSeanceIntoView` returns when the date is not shown), `:255-262`.
- Smallest patch: in the "Nouvelle séance" `onClick` (`agenda.tsx:258`), when `shownDays` does not contain today, call `setSlot({ date: shownDays[0].iso })` (no time) instead of `nextQuarterHourSlot()`.

### U48 (Low) Five toasts still lack the French space before "!"
- Observed: "Patient supprimé!" (`components/patient-actions.tsx:53`), "Aucune séance sélectionnée!" (`app/(dashboard)/facturation/[patientId]/page.tsx:179`, `:287`), "Veuillez générer la facture pour pouvoir la télécharger!" (`:253`), "Email envoyé avec succès!" (`:322`).
- Evidence: toast text captured in `p05.mjs` and `p09.mjs` output.
- Smallest patch: a space before each "!" in these five strings, as in 15.9.

### U49 (Low) An empty search also raises a warning toast
- Reproduce: search one patient, delete it from its row menu.
- Observed: two toasts at once, "Patient supprimé!" and the warning "Aucun patient trouvé", next to an empty state that already says "Aucun patient ne correspond à cette recherche".
- Evidence: toast text in `p09.mjs` output.
- Location: `app/(dashboard)/_components/no-patients-found.tsx:8-10`.
- Smallest patch: remove the `useEffect` that calls `toast.warning`, and the `toast` and `useEffect` imports.

### U50 (Low) The agenda header across two years
- Observed: the week of 28/12/2026 is headed "Décembre - janvier 2027": the year shows once, and the two months are cased differently.
- Evidence: `p17.mjs` output.
- Location: `app/(dashboard)/_components/agenda.tsx` (`formatWeekHeader`).
- Smallest patch: when the week spans two years, format it as "Décembre 2026 - Janvier 2027".

Dropped by the self-critique pass: the 404 page's missing `<main>` landmark (axe moderate, generic) and arrow keys not moving within the time picker (generic). The split-dialog violation was merged into U44.

## Perfection roadmap

- Quick wins (24-48 h): U44, U45, U46, U48, U49, U50.
- Structural (1-2 weeks): U47 (decide which day "Nouvelle séance" proposes outside the current week).
- Still open from earlier: U29 (assets).

## Hold this in your hands

The object now feels finished in the places that matter to this practitioner. An invoice has a number that does not change, the practitioner's identifiers are on it, a second account starts its own count, and the billing page no longer shows a false zero. The surface is calm at every width, and route-level accessibility is clean. The remaining faults sit where the earlier audits never looked: inside open dialogs and menus, where the labels are not tied to their controls and a green badge is a shade too light. The one fault the persona would feel is about time. Looking at next week and pressing "Nouvelle séance" starts on today, and the booked séance vanishes from view. I would hand this to a colleague, and I would tell them to check the date before saving.
