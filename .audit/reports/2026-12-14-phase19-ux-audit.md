# UX audit: pollorga-front, 2026-12-14 (after phase 19)

Persona (locked): `solo-practitioner` (`.audit/personas/solo-practitioner.md`). A self-employed health practitioner with medium tech comfort and little time. Uses the app between séances on a 1280-1440 px laptop and checks the agenda on a 375 px phone. Worried about invoicing mistakes and patient confidentiality.

Target: production build (`next start -p 3001`) of `main` at `a2aa1cc` (after 19.4), built in a separate worktree. The `next start` already on port 3000 was built at 21:40, before the phase 19 commits, so it was not used. Convex: phase 19 changed no file under `convex/`. Accounts: the Clerk test users "Audit A" and "Audit B", with copies of their browser profiles from the phase 18 run.

Browser tool: Puppeteer's Chrome 139, headless, over the DevTools protocol, one profile per account. A recorder logged every console warning and error, every failed request and every response >= 400 to `.audit/evidence/2026-12-14-phase19/`. The scripts are in `scripts/`, and every axe run is in `axe.jsonl`.

Allowlist: `.audit/config.yml`, unchanged.

Scope as asked: axe-core on each route, and with each menu, dialog, list and picker open. Since 19.3 the date lists are native `<select>` elements, whose open list is drawn by the browser and is not in the DOM. For those, axe ran with each list focused and after a keyboard change, and the change itself was checked (`nativeSelects` in `scripts/axe.mjs`).

```
═══════════════════════════════════════════════════════════
VERDICT: Fail

Persona: solo-practitioner
Surfaces audited: 8 / 8 routes for A and 7 for B (no 404 probe), at 1440 and 375,
  plus 73 axe runs with an overlay open or a state changed: 12 menu runs (séance menu,
  patient row menu, status submenu, Clerk avatar menu, at 1440 and 375, A and B),
  26 dialog runs (new séance with and without recurrence at 1440 and 375, move at 1440
  and 375, split, note, séance delete, patient delete, new patient at 1440 and 375,
  note delete, invoice send, time picker in 3 dialogs and at 375, patient picker),
  7 Radix list runs (type, duration, frequency, split duration, patient picker, billing
  patient list at 1440 and 375), 21 native date list runs (5 places, plus the move
  dialog at 375), 4 page-state runs and 2 toast runs
Interaction Manifest: complete (133 entries, .audit/evidence/2026-12-14-phase19/manifest.jsonl)

Phase 19 gates: U51, U52, U53, U54, U55 cleared (see "Phase 19 checks").

Hard Gates: console errors [0 reportable] (2 raw: the audit's own /nope 404 probe),
  warnings [0 reportable] (99 allowlisted: Clerk dev keys), network 5xx [0],
  403/404 auth [0 organic] (2 raw: the same /nope probe),
  layout-collapse [1: billing patient list at 375, U56],
  axe Critical [0],
  axe Serious [1 finding, 2 runs: billing patient list (U56)].
  On the 30 route runs: axe Critical 0, Serious 0.
Performance (on /agenda, 3 cold loads, unthrottled): LCP 2.05-2.28 s / CLS 0 /
  INP 56-72 ms. Thresholds 4.0 s / 0.25 / 500 ms: green.

Findings (after self-critique):
  Critical: 0    High: 1 (gate-driven)    Medium: 1    Low: 2

Self-critique pass (sub-agent): Drafted 6  Kept 3  Generic 3  Duplicate 0
  (U58 was found after the pass, while taking U56's evidence; see its note)

Time per phase: Phase 3 ~11 m (19:00-19:12 UTC) / Total ~25 m of browser time
Manifest plausibility: 133 entries, median gap 2.8 s, span 10.5 m, 111 screenshots
  (> 2 per route), every route's console read through the recorder

TOP 5 (ranked by impact × ease):
  1. U56 Billing patient list. Last axe serious, and off-screen on a phone; the native
     select primitive that fixes it is already written.
  2. U58 Billing list in creation order. One sort makes 503 names findable, and type-ahead
     on the native list from U56 then works by surname.
  3. U57 Two chevron styles in one form. Reusing the same primitive in date-select.tsx
     makes the date lists match the selects above them.
  4. U59 Escape after "Déplacer" or "Supprimer" leaves the menu open, unlike the note
     dialog since U54.
  (Only four findings survived; no fifth slot filled.)
═══════════════════════════════════════════════════════════
```

## Phase 19 checks

| ID | Status | Proof |
|---|---|---|
| U51 | Fixed | The day, month and year lists are native selects with `aria-label` "Jour", "Mois", "Année" in all five places. axe with each one focused and after ArrowDown: clean in "Nouvelle séance", "Déplacer la séance" (1440 and 375), "Séance écourtée ?", "Ajouter un patient" (1440 and 375) and the patient page in edit mode (21 runs). No `scrollable-region-focusable` and no `aria-hidden-focus` on any date list. The keyboard changes the value (Jour 21 -> 22, Mois mars -> avril). "Annuler" on the patient page restores 3 / mars / 1988. Picking 31 then février clears the day, shows "Choisissez le jour" and sets `aria-invalid` (`shots/A-17-feb31-hint.png`). A patient created at 375 with 28/02/1985 reopens with 28 / Février / 1985 (`shots/A-17-patient-edit-roundtrip.png`) |
| U52 | Fixed | axe on the time picker in "Nouvelle séance", "Déplacer la séance", "Séance écourtée ?" and at 375: no `aria-dialog-name`. Title "Choisir une heure" (`sr-only`) |
| U53 | Fixed | axe with the patient picker open and "zo" typed: clean. `PopoverContent` has `aria-label="Rechercher un patient"` |
| U54 | Fixed | Keyboard: séance block, Enter, arrows to "Ajouter une note", Enter, Escape. The menu is closed (`[role=menu]` count 0) and focus is back on the "Zoé Martin-O'Brien 17:00-17:45 Suivi" block. Next Tab goes to the next séance block. The note dialog traps focus (0 of 25 Tabs leave it) |
| U55 | Fixed | "Nouvelle séance" at 1440x900: 638 px tall, was 729. The unticked recurrence block is 32 px (`587-619`), "Enregistrer" follows it (`shots/A-17-new-seance-filled.png`) |

## Threads walked

| Thread | Account | Result | Notes |
|---|---|---|---|
| Book on next week, day picked with the keyboard | A | Done | Chloé N'Diaye, Jour moved 21 -> 23 with ArrowDown x2 on the native list, 11:00. "Séance ajoutée !" and the block is in column "MER 23" (`shots/A-17-after-save.png`). Left in the test account |
| Create, check and delete a patient | A | Done | "Anaïs Zzaudit-Test", born 12/03/1990 through the native lists: "Patient ajouté !". The delete dialog names her and suggests « Terminé ». "Patient supprimé !", one toast |
| Create a patient on the phone | A | Done | "Élodie Zzaudit-Dupré", born 28/02/1985, at 375. Birth date read back in edit mode. Left in the test account |
| Close each séance-menu dialog with the keyboard | A | Done, one inconsistency | Note: menu closed, focus on the block. Move and delete: focus on their menu item, menu still open (U59) |
| Preview an invoice, open the send confirmation | A | Confirmation only | "La facture sera envoyée à audit-a+zoe@example.com. Continuer ?", cancelled, no email sent |
| Pick another patient on the billing page | A | Hard | 503 names in creation order, list wider than the phone (U56, U58) |
| Cross-account spot check | B | Refused | `seance.list_by_patient` on A's patient fails with "Patient introuvable", and `/patients/<A id>` shows "Patient introuvable" |

Persona's end-of-thread answer: "Booking and moving are fine now, and the date lists open the phone's own wheel. Switching patient on the invoice page is the one place where I scroll a long, jumbled list, and on my phone it runs off the screen."

## Scenario battery

Phase 19 changed the date lists, two labels, one class and the note dialog's focus, so the scenarios were rerun where those reach and carried over from the phase 17 and 18 runs elsewhere.

| # | Scenario | Result |
|---|---|---|
| 1 | First contact | B's 7 routes clean at 1440 and 375; "Nouvelle séance" clean for B |
| 2 | Interrupted workflow | Carried over (no change in phase 19) |
| 3 | Wrong turn | Picking 31 février asks for the day again instead of saving a wrong date; "Annuler" on the patient page restores the date |
| 4 | Returning user | Carried over |
| 5 | Keyboard only | Native lists work with the arrow keys; dialogs trap focus; note dialog returns focus (U54 fixed); move and delete leave the menu open (U59) |
| 6 | Heavy data | 503 patients: the billing patient list is unsorted and overflows on a phone (U56, U58) |
| 7 | Destructive confidence | Séance, patient and note deletes and the invoice send all name their target |
| 8 | Second user | B cannot read A's séances or patient page |
| 9 | Lifecycle position | A (populated, 503 patients) and B (one patient) both swept |
| 10 | Round trip | Séance booked on 23/12 shows without a reload; birth date saved at 375 reads back in edit mode |
| 11 | Data seasoning | Carried over |

Stress recipes run: layout detection at 375 / 768 / 1024 / 1280 / 1440 / 1920 on the agenda, patient and billing routes (no overflow, no clipped text, no vertical text); "Déplacer la séance" at 375 (no overflow; "Année" wraps to a second row); real-flavour data ("Anaïs", "Élodie", "N'Diaye", "Martin-O'Brien", "Zzaudit-Dupré", "À bientôt !" in the custom mail body).

Not counted as a finding: the first axe run on the billing page reported `color-contrast` on the "Aucune séance sélectionnée !" toast (2.7:1). It ran at 4.0 s, during the toast's fade-out. Rerun at 1.2 s and 3.8 s: text `rgb(23,23,23)` on white, clean (`scripts/s16.mjs`).

## Findings

### U56 (High, axe serious and layout collapse) The billing page's patient list
- Layer: Interaction. Surface: `/facturation/[patientId]`, "Patient" list open, at 1440 and 375, account A (503 patients).
- Reproduce: 1. Facturation, open a patient. 2. Click the patient name at the top ("Zoé Martin-O'Brien"). 3. Run axe. 4. Repeat at 375x667 and measure the list.
- Observed: `scrollable-region-focusable` on the Radix Select viewport (its items have `tabindex="-1"`) and `aria-hidden-focus` on `<main>` (Radix Select sets `aria-hidden` on `<main>`, which still holds the page's buttons). Same two rules, same cause as U51; this list was not opened in the phase 18 run. At 375 the list spans x = 10 to 652 on a 375 px viewport, so 277 px of it, with the end of the longer names, is off-screen (`shots/A-18-375-billing-patient-list.png`).
- Expected: no axe serious violation with the list open, and a list that fits the phone.
- Evidence: `axe.jsonl` "listbox: patient on facturation" (2 runs), `shots/A-18-1440-billing-patient-list.png`, `scripts/s19.mjs` output.
- Location: `app/(dashboard)/facturation/[patientId]/page.tsx:361-377`.
- Smallest patch: replace that `<Select>` with `NativeSelect` from `components/ui/native-select.tsx` (in the working tree, untracked: commit it with this change): `<NativeSelect aria-label="Patient" placeholder="Sélectionner un patient..." value={selectedPatientId ?? ""} onChange={(e) => { setSelectedPatientId(e.target.value); router.push(`/facturation/${e.target.value}`); }}>` with one `<option value={patient._id}>` per patient, and drop the `Select*` import if nothing else uses it. On a phone this opens the system picker, which fits the screen.

### U58 (Medium) The billing patient list is in creation order
- Layer: Architecture. Surface: same list, 1440 and 375.
- Reproduce: open the list with 503 patients.
- Observed: "Zoé Martin-O'Brien, Théo N'Diaye-22, Gabriel Fontaine, Chloé N'Diaye, Jules Dubois…": not alphabetical (`alphabetical: false`, `scripts/s19.mjs`). `patients.get` returns the `by_user` index order. Type-ahead jumps by first name ("Ch" -> "Chloé N'Diaye"), so finding a surname means scrolling. The séance dialog's patient picker has a search box, so it is not affected.
- Expected: names sorted, so the persona can scan or type to the patient.
- Evidence: `shots/A-18-375-billing-patient-list.png`, `scripts/s19.mjs` output.
- Location: `app/(dashboard)/facturation/[patientId]/page.tsx:70`.
- Smallest patch: `const sortedPatients = useMemo(() => [...(patients ?? [])].sort((a, b) => a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr")), [patients]);` and map `sortedPatients` in the list; render each option as `{patient.lastName} {patient.firstName}` so type-ahead works by surname.
- Note: found after the self-critique pass, while taking U56's evidence. Kept on my own judgement: specific to this page and to the 503-patient account.

### U57 (Low) Two chevron styles in one form
- Layer: Visual. Surface: "Nouvelle séance", "Déplacer la séance", "Séance écourtée ?", "Ajouter un patient", patient page in edit mode; 1440 and 375.
- Observed: the date lists show the browser's own solid chevron; the "Type de séance" and "Durée" selects right above them show the 50 %-opacity lucide `ChevronDown` (`shots/A-17-new-seance-filled.png`, `shots/A-17-move-375.png`).
- Expected: one select look per form.
- Location: `components/date-select.tsx:53` (`selectClass`), `:112-150`.
- Smallest patch: render the three lists with `NativeSelect` (same primitive as U56), keeping `aria-label`, `aria-invalid`, `aria-describedby`, `value`, `disabled`, `onChange`, the width classes (`w-20`, `w-32`) on its wrapper, and `placeholder` "Jour" / "Mois" / "Année" in place of the disabled empty option.

### U59 (Low) Escape after "Déplacer la séance" or "Supprimer" leaves the menu open
- Layer: Interaction. Surface: `/agenda`, séance menu, keyboard, 1440.
- Reproduce: 1. Focus a séance block, Enter. 2. Arrow to "Déplacer la séance", Enter. 3. Escape.
- Observed: focus on the "Déplacer la séance" menu item and the menu still open (`menus: 1`); same for "Supprimer". Since U54, "Ajouter une note" closes the menu and returns focus to the block. A keyboard user needs a second Escape after a move or delete, one after a note.
- Expected: the same end state for all three: menu closed, focus on the séance block.
- Evidence: `scripts/s15.mjs` output in this run.
- Location: `app/(dashboard)/_components/seance-actions.tsx:160-190` (move, split and delete dialogs nested in `DropdownMenuItem` with `onSelect={(e) => e.preventDefault()}`), `:193-201` (note dialog outside the menu, with `returnFocusRef`).
- Smallest patch: give the three alert dialogs the note dialog's pattern: open them from state set in `onSelect` (without `preventDefault`), render them after `</DropdownMenu>`, and pass the séance block's ref to their `onCloseAutoFocus`. Check by hand: Escape in each leaves the menu closed and focus on the block.

Dropped by the self-critique pass: "Année" wrapping to a second row at 375 (no overflow, ordinary flow), the 404 page's missing `<main>` landmark (generic, also dropped in the phase 17 and 18 runs), and axe moderate `region` on every open Radix popper (library-wide).

## Perfection roadmap

- Quick wins (24-48 h): U56 and U57 together (commit `components/ui/native-select.tsx`, use it in two places), U58.
- Structural (1-2 weeks): U59 (three dialogs move out of the menu).
- Still open from earlier: U29 (assets).

## Hold this in your hands

Phase 19 closed every item it took on, and closed them properly: the date lists now open the phone's own wheel, catch a 31st of February, and save what was picked; the pickers have names; closing a note puts you back where you were. Every route and every dialog in the booking flow is clean under axe, at both widths, for both accounts. What is left sits on the billing page, the one place this audit had not opened before: the patient switcher is the old kind of list, it scrolls 503 unsorted names, and on a phone it runs off the edge. That is one primitive, already written and sitting uncommitted in the tree, used in two places, plus a sort. I would hand this to a colleague today, and I would ask for the billing list before calling it accessible.
