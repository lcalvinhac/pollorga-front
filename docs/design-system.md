# Design system Pollorga : audit des tokens et des composants

Version 0.1, 2026-12-17. Prompt 3 de `docs/ui-upgrade-prompts.md`. Références : `docs/brand-guidelines.md` (charte, écarts B1 à B32) et `.audit/reports/2026-12-17-visual-audit.md` (constats V1 à V16). Aucun fichier de code modifié.

`CLAUDE.md` et `front-conventions` priment. Les tokens restent dans `app/globals.css` et `tailwind.config.ts` ; ce document décrit l'existant et propose des écarts à corriger, il n'est pas une seconde source.

**Méthode.**
1. `validate-tokens.cjs` (skill `design-system`, plugin 2.15.0) sur `app/` et `components/`, puis tri à la main. Le script ne voit que les hex et les px écrits en CSS ou en chaîne : les classes Tailwind de palette brute (`bg-white`, `text-gray-200`) et les valeurs arbitraires (`text-[hsl(...)]`) ont été cherchées par `grep`.
2. Comptage de l'usage de chaque token (classes Tailwind dans `app/`, `components/`, `hooks/`, `lib/`).
3. Contrastes WCAG 2.2 calculés depuis les valeurs HSL de `app/globals.css`, opacités comprises.
4. États des composants lus dans `components/ui/`, puis mesurés dans le build de production de `main` (57d940a) : styles calculés après survol, tabulation, saisie invalide. Script `.audit/evidence/2026-12-17-visual/scripts/ds-states.mjs`, captures dans `.audit/evidence/2026-12-17-visual/ds/`. Données fictives du compte Audit A ; le profil praticien n'a pas été modifié (vérifié après le test).

## Synthèse

| ID | Sujet | Gravité | Effort | Nouveau token |
|---|---|---|---|---|
| T1 | `Input` et `Textarea` n'ont aucun indicateur de focus | Élevée | S | Non |
| T2 | Cinq styles de focus différents selon le composant | Moyenne | S | Non |
| T3 | Aucun état d'erreur visuel sur les champs, malgré `aria-invalid` | Élevée | S | Non |
| T4 | Contour des champs et piste du switch à 1,5:1 | Moyenne | S | Non (valeur de `--input`) |
| T5 | Texte or codé en dur à 4 endroits | Moyenne | S | **Oui** : `--gold-foreground` |
| T6 | Couleurs hors tokens dans les primitives (`bg-white`, `text-white`, `text-gray-*`, `dark:`) | Faible | S | Non |
| T7 | Voile des dialogues noir à 80 % | Faible | S | Non |
| T8 | Ombres : trois tokens morts ou cassés, ombres Tailwind par défaut à côté des ombres de marque | Faible | S | Non |
| T9 | Rayons : les cartes utilisent `rounded-xl`, hors de l'échelle `--radius` | Faible | S | Non (alias de config) |
| T10 | Tokens et variantes en double ou inutilisés | Faible | S | Non (suppressions) |
| T11 | `Textarea` ne ressemble pas aux autres champs | Moyenne | S | Non |
| T12 | L'état désactivé sert d'état « lecture seule » | Moyenne | S | Non |
| T13 | Survol absent sur les champs, présent et différent ailleurs | Faible | S | Non |
| T14 | Hiérarchie des boutons dans les dialogues | Faible | S | Non |
| T15 | Quatre implémentations de badge, dont une sous 4,5:1 | Moyenne | M | Non (primitive à créer) |
| T16 | Facture et e-mail : 26 couleurs hors palette | Moyenne | M | Non |
| T17 | Or sur piste claire dans les jauges et le graphique | Faible | S | Non |

Effort : S = quelques classes ou une valeur ; M = un composant à écrire ou un fichier à reprendre.

**Couche de tokens.** Aucune couche « composant » (`--button-bg`…) n'est justifiée : les primitives shadcn lisent déjà les tokens sémantiques, et les écarts viennent de classes qui les contournent, pas d'un manque de niveau. Un seul token sémantique manque, constaté à quatre endroits : la couleur de texte sur fond or (T5). Le reste se corrige en changeant une valeur (T4), en supprimant (T8, T10) ou en remplaçant des classes.

## 1. Résultat de `validate-tokens.cjs`

| Dossier | Fichier | Signalements | Tri |
|---|---|---|---|
| `app/` | `api/generate-invoice/invoice-styles.ts` | 26 hex, 33 px | **px : faux positifs.** CSS embarqué de la facture, mise en page d'impression (`max-width: 800px`, marges) : autorisé. **Hex : autorisés dans leur forme, à aligner sur la palette** (T16) |
| `app/` | `api/send/email-template.tsx` | 20 hex | Style en ligne obligatoire dans un e-mail : autorisé. **Couleurs à aligner sur la palette** (T16) |
| `components/` | `ui/chart.tsx:58` (3 fois) | `#ccc`, `#fff` | **Faux positifs.** Sélecteurs qui ciblent les couleurs par défaut de Recharts pour les remplacer par des tokens (`[stroke='#ccc']:stroke-border/50`) |

Code de sortie 1 pour les deux dossiers ; aucun signalement dans les composants de page.

Hors de portée du script, trouvés par `grep` :

| Classe | Où | Suite |
|---|---|---|
| `bg-white` | `input.tsx:11`, `select.tsx:22`, `native-select.tsx:28`, `checkbox.tsx:16`, `switch.tsx:22` (pastille) | T6 |
| `text-white` | `app/(dashboard)/_components/seance.tsx:39` (bloc bilan) | T6 |
| `text-gray-200`, `dark:text-gray-600` | `components/auth/loading.tsx:30` | T6, V11 |
| `bg-black/80` | `dialog.tsx:24`, `alert-dialog.tsx:21` | T7 |
| `text-[hsl(38_70%_32%)]` | `patient-status.tsx:22`, `seance-status.tsx:54`, `patient-actions.tsx:130`, `practitioner-profile-banner.tsx:18` | T5 |

## 2. Inventaire des tokens

### Couleurs

| Token | Valeur | Usages | Constat |
|---|---|---|---|
| `background` | `#F6F5EE` | page | OK |
| `background-light` / `backgroundLight` | identique à `background` | 2, `time-picker.tsx:42-43` | **Alias en double** (commentaire « kept for older classes », `globals.css:24`) : T10 |
| `foreground`, `card-foreground`, `popover-foreground` | `#1D2734` | nombreux | Triple alias voulu par shadcn : garder |
| `card`, `popover` | `#FFFFFF` | nombreux | OK ; `bg-white` les contourne (T6) |
| `primary` / `primary-foreground` | marine / crème | 13 / 10 | OK |
| `secondary` / `accent` | **même valeur** `47 26% 89%` | 2 / 21 | Deux rôles (bouton calme, survol) pour une teinte : acceptable, à documenter, pas à fusionner |
| `muted` / `muted-foreground` | `#EEEBE2` / `#676D74` | 12 / 61 | Paire à 4,39:1 en texte (T15) |
| `brand` / `brand-soft` | `#306AA1` / `#E7F0F8` | 21 / 6 | OK |
| `gold` / `gold-soft` | `#DFB03A` / `#F9F1DC` | 6 / 4 | **Pas de couleur de texte associée** : T5 |
| `success` / `success-soft` | `#2A6F4F` / `#E2F3EB` | 6 / 3 | OK |
| `destructive` / `-foreground` / `-soft` | `#AE2929` / crème / `#FAEAEA` | 9 / 1 / 1 | OK |
| `border` | `#E0DDD2` | 15 | Décoratif : pas d'exigence de contraste |
| `input` | `#D3D0C5` | 12 | **1,54:1 sur blanc** pour le contour des champs : T4 |
| `ring` | = `brand` | 7 | OK (5,6:1) |
| `chart-1`, `chart-2` | bleu, or | 2 (`facturation/page.tsx:32-36`) | OK |
| `chart-3` à `chart-5` | marine, vert, rouge | **0** | Réservés ; à garder seulement si V4 (légende à trois segments) en utilise un : T10 |

### Ombres (`tailwind.config.ts:17-23`)

| Token | Usages | Constat |
|---|---|---|
| `shadow-card` | 11 | Ombre de marque (marine) : OK |
| `shadow-lift` | 6 | Ombre de marque au survol : OK |
| `shadow-inset` | 1 (`textarea.tsx:12`) | Gris neutre `rgba(186,186,186)`, hors marque : T8, T11 |
| `shadow-right-md`, `shadow-bottom-md` | **0** | Inutilisés, et leur valeur finit par `;` (CSS invalide si on les utilisait) : T8 |
| `shadow-sm` (défaut Tailwind) | 5 : champs, case, switch | Noir à 5 % : T8 |
| `shadow-md`, `shadow-lg`, `shadow-xl` (défaut) | 7 : menus, popover, select, infobulle du graphique, pastille du switch, time-picker | Noir, plusieurs niveaux pour un même rôle (surface flottante) : T8 |

### Rayons

`--radius: 0.625rem` (10 px) ; `lg` = 10 px, `md` = 8 px, `sm` = 6 px (`tailwind.config.ts:80-84`). Usages : `rounded-md` 21, `rounded-sm` 11, `rounded-lg` 4, **`rounded-xl` 15** (Card, Table, agenda, cartes de page, états vides : 12 px, valeur Tailwind par défaut, non reliée à `--radius`), `rounded-2xl` 1 (Textarea), `rounded-full` 14 (pastilles, switch). T9.

### Typographie

`font-sans` (Hanken Grotesk) et `font-mono` (DM Mono) reliés aux variables de `next/font` : OK. Échelle : classes Tailwind par défaut, plus `text-[10px]` et `text-[11px]` dans l'agenda (B17, V14). Pas de token à ajouter.

## 3. Contrastes

Calculés depuis les valeurs HSL de `app/globals.css` ; une couleur avec opacité est composée sur son fond réel. Texte normal : 4,5:1 ; grand texte : 3:1 ; élément d'interface et graphique (non-texte) : 3:1 (WCAG 1.4.11). Les composants désactivés sont exemptés par WCAG.

### Texte

| Usage | Texte | Fond | Ratio | Verdict |
|---|---|---|---|---|
| Texte courant | `foreground` | `background` | 13,79 | OK |
| Texte sur carte | `foreground` | `card` | 15,08 | OK |
| Texte au survol | `accent-foreground` | `accent` | 12,19 | OK |
| Texte secondaire | `muted-foreground` | `background` | 4,77 | OK |
| Texte secondaire, placeholder | `muted-foreground` | `card` | 5,21 | OK |
| En-tête de tableau | `muted-foreground` | `muted/80` sur `card` | 4,55 | OK, à la limite |
| Pilule « Facturée » | `muted-foreground` | `muted` | **4,39** | **Échec** en 12 px (T15) |
| Bouton principal | `primary-foreground` | `primary` | 13,79 | OK |
| Bouton principal au survol | `primary-foreground` | `primary/90` | 10,28 | OK |
| Bouton secondaire | `secondary-foreground` | `secondary` | 12,19 | OK |
| Bouton destructif | `destructive-foreground` | `destructive` | 6,13 | OK |
| Lien | `brand` | `card` / `background` | 5,64 / 5,16 | OK |
| **Badge bleu** | `brand` | `brand-soft` | 4,90 | OK |
| **Badge or** | `hsl(38 70% 32%)` | `gold-soft` | 4,89 | OK, mais couleur codée en dur (T5) |
| **Badge vert** | `success` | `success-soft` | 5,24 | OK |
| **Badge rouge** | `destructive` | `destructive-soft` | 5,77 | OK |
| **Badge gris** | `foreground/80` | `muted` | 7,06 | OK |
| Bloc bilan de l'agenda | blanc | `brand` | 5,64 | OK (crème : 5,16, OK aussi) |
| Bloc suivi de l'agenda | `primary-foreground` | `primary` | 13,79 | OK |
| Message d'erreur | `destructive` | `card` | 6,70 | OK |
| Champ désactivé, fiche patient | `foreground` à 50 % | `card` | **3,09** | Exempté s'il est vraiment désactivé ; échec en lecture seule (T12, V9) |
| Placeholder désactivé | `muted-foreground` à 50 % | `card` | 2,03 | Exempté |
| Or en texte (à proscrire) | `gold` | `card` / `gold-soft` | 2,02 / 1,79 | **Échec** : jamais en texte (non utilisé aujourd'hui) |

### Non-texte

| Élément | Couleur | Fond | Ratio | Verdict |
|---|---|---|---|---|
| Contour d'un champ | `input` | `card` | **1,54** | **Échec** (T4) |
| Piste du switch éteint | `input` | `card` | **1,54** | **Échec** (T4) |
| Piste du switch allumé | `success` | `card` | 6,03 | OK |
| Anneau de focus | `ring` | `card` / `background` | 5,64 / 5,16 | OK |
| Trait séparateur | `border` | `card` | 1,36 | Décoratif, non exigé |
| Jauge « facturées » | `gold` | piste `muted` | 1,70 | Faible ; le pourcentage écrit à côté compense (T17) |
| Jauge « payées » | `brand` | piste `muted` | 4,75 | OK |
| Segment or du donut | `chart-2` | `card` | 2,02 | Faible (T17, V4) |

## 4. États des composants

Légende : « global » = la règle `:focus-visible { outline: 2px solid ring; outline-offset: 2px }` de `app/globals.css`. Les valeurs marquées « mesuré » viennent du build de production.

### Button (`components/ui/button.tsx`)

| Variante | Défaut | Survol | Focus | Actif | Désactivé | Erreur |
|---|---|---|---|---|---|---|
| `default` | marine, `shadow-card` | `primary/90`, `shadow-lift`, monte d'1 px | global, 2 px bleu décalé de 2 px (mesuré) | redescend, `scale-[0.98]` | `opacity-50`, plus de pointeur | sans objet |
| `outline` | `bg-card`, `border-input` (1,54:1) | `bg-accent`, monte d'1 px | global | idem | idem | sans objet |
| `secondary` | `bg-secondary` | `secondary/70` (plus clair que le fond `accent`), monte d'1 px | global | idem | idem | sans objet |
| `ghost` | transparent | `bg-accent`, ne monte pas | global | `scale-[0.98]` | idem | sans objet |
| `link` | `text-brand` | souligné | global | pas d'échelle | idem | sans objet |
| `destructive` | rouge, `shadow-card` | `destructive/90`, monte d'1 px, **sans** `shadow-lift` | global | idem | idem | sans objet |
| `confirm` | identique à `default` | | | | | **inutilisée** (T10) |

Tailles : `default` 40 px, `sm` 32 px, `lg` 44 px (**inutilisée**), `icon` 40x40.

### Champs

| Composant | Défaut | Survol | Focus | Actif | Désactivé | Erreur |
|---|---|---|---|---|---|---|
| `Input` | `bg-white`, `border-input` 1,54:1, `shadow-sm` | **aucun** (mesuré) | **aucun** : `focus-visible:outline-none` sans remplacement, bordure inchangée (mesuré, `ds/input-focus.png`) | sans objet | `opacity-50` | **aucun** : `aria-invalid="true"` posé, bordure et fond inchangés (mesuré, `ds/input-error.png`) ; seul le message `FieldError` en dessous |
| `Textarea` | **pas de bordure**, `shadow-inset` gris, `rounded-2xl`, `min-h-[240px]` | aucun | **aucun** (mêmes classes qu'`Input`, non mesuré) | sans objet | `opacity-50` | aucun |
| `Select` (Radix) | comme `Input`, chevron à 50 % | aucun | anneau 1 px bleu, sans décalage, sur `:focus` (aussi au clic) (mesuré) | liste : `bg-accent` sur l'option | `opacity-50` | **aucun** (mesuré, `ds/select-error.png`) |
| `NativeSelect` | comme `Select` | aucun | anneau 1 px sur `:focus` (mesuré) | liste du navigateur | `opacity-50` | aucun ; `date-select.tsx:117` pose `aria-invalid` |
| `Checkbox` | 16x16, `bg-white`, `border-input` | aucun | anneau 1 px, sans décalage (mesuré) | coché : fond marine, coche crème | `opacity-50` | sans objet |
| `Switch` | piste `input` (1,54:1), pastille `bg-white` + `shadow-lg` | aucun | anneau 2 px décalé de 2 px (mesuré) | allumé : piste `success` | `opacity-50` | sans objet |

### Dialog et AlertDialog

| Élément | Défaut | Survol | Focus | Remarque |
|---|---|---|---|---|
| Voile | `bg-black/80` (mesuré `rgba(0,0,0,0.8)`) | | | T7 |
| Contenu | `bg-card`, `shadow-lift`, `rounded-lg` sur `sm` | | | OK |
| Croix (Dialog seulement) | icône 16 px à 70 % d'opacité | 100 % | `focus:ring-2` décalé (au clic aussi) | 16x16 (V15) |
| Pied | `flex-col-reverse` puis ligne à droite | | | « Annuler » en `link` (AlertDialog, séance, note) ou en `secondary` (patient) ; action principale en `secondary` dans la note : T14 |

### Badges (aucune primitive)

| Implémentation | Forme | Couleurs | Survol | Focus | Remarque |
|---|---|---|---|---|---|
| `PatientStatus` (`_components/patient-status.tsx:34`) | `span`, pastille avec point, `px-2.5 py-0.5 text-xs` | brand, success, or codé en dur | aucun | sans objet | passe sur 2 lignes (V6) |
| `SeanceStatus` (`_components/seance-status.tsx:62`) | **`button`** stylé en pastille, sans point | brand, success, or codé en dur, destructive, gris | monte d'1 px, `brightness-95` | global | rien ne dit que c'est un lien (V7) |
| « Facturée » (`patient-seances.tsx:25`, `seance-table.tsx:44`) | pastille `px-2` | `muted-foreground` sur `muted` | aucun | sans objet | **4,39:1** |
| Sous-menu de statut (`patient-actions.tsx:104-130`) | élément de menu teinté | brand, success, or codé en dur | `focus:bg-accent` | menu | Mêmes couleurs que `PatientStatus` : cohérent |

## 5. Écarts

### T1 (Élevée, S) `Input` et `Textarea` n'ont aucun indicateur de focus
- Preuve : `components/ui/input.tsx:11` et `textarea.tsx:12` contiennent `focus-visible:outline-none`, que Tailwind place dans la couche `utilities`, au-dessus de la règle globale de `globals.css`. Rien ne la remplace. Mesuré sur `/settings` après tabulation : contour `none`, bordure `rgb(211,208,197)` identique à l'état normal, ombre identique (`ds/input-focus.png`).
- Impact : au clavier, on ne voit pas quel champ est actif (WCAG 2.4.7, niveau AA). Concerne les paramètres, la fiche patient, la création de patient, la recherche, les notes et le mail personnalisé.
- Correctif : retirer `focus-visible:outline-none` des deux primitives pour hériter du contour global, comme `Button`.

### T2 (Moyenne, S) Cinq styles de focus
- Preuve (mesuré) : `Button` contour global 2 px décalé de 2 px ; `Switch` anneau 2 px décalé de 2 px ; `Select` et `NativeSelect` anneau 1 px sans décalage, déclenché par `:focus` (donc aussi au clic de souris) ; `Checkbox` anneau 1 px ; croix du `Dialog` `focus:ring-2`. `Input` et `Textarea` : rien (T1).
- Correctif : une seule règle, le contour global. Retirer de `select.tsx:22`, `native-select.tsx:28`, `checkbox.tsx:16`, `switch.tsx:14` et `dialog.tsx:47` les classes `outline-none`, `focus:ring-*`, `focus-visible:ring-*` et `ring-offset-*`.

### T3 (Élevée, S) Les champs en erreur ne changent pas d'aspect
- Preuve : `aria-invalid` est posé dans 8 champs (`patient-form.tsx:84-119`, `settings/page.tsx:96`, `seance-create-modal.tsx:243-371`, `date-select.tsx:117`), mais aucune primitive ne le stylise. Mesuré : SIRET invalide et dialogue de séance soumis vide, bordure et fond inchangés ; seul le texte rouge de 12 px en dessous signale l'erreur, et un toast le répète (`ds/select-error.png`).
- Impact : dans un dialogue de séance à trois erreurs, il faut lire chaque ligne pour trouver le champ fautif.
- Correctif : dans `Input`, `Textarea`, `SelectTrigger` et `NativeSelect`, ajouter `aria-[invalid=true]:border-destructive` (variante arbitraire disponible en Tailwind 3.4.17). Pas de nouveau token.

### T4 (Moyenne, S) Contour des champs et piste du switch à 1,54:1
- Preuve : `--input` vaut `47 14% 80%` (`#D3D0C5`), soit 1,54:1 sur blanc ; WCAG 1.4.11 demande 3:1 pour la limite d'un champ et la piste d'un switch éteint.
- Correctif : changer la valeur de `--input` (pas de nouveau token). `47 10% 55%` donne 3,09:1. `--input` sert aussi au contour des boutons `outline` et des cases : à valider à l'œil sur l'agenda, la facturation et les dialogues. Si le rendu paraît trop dur, alternative : garder `--input` pour les boutons et passer les seuls champs à `border-foreground/40`.

### T5 (Moyenne, S) Texte or codé en dur : seul token à ajouter
- Preuve : `text-[hsl(38_70%_32%)]` à 4 endroits (§1). L'or de la palette ne peut pas servir de texte (2,02:1).
- Correctif : ajouter `--gold-foreground: 38 70% 32%;` dans `app/globals.css` et `gold.foreground` dans `tailwind.config.ts`, puis remplacer les quatre classes par `text-gold-foreground`. Contraste sur `gold-soft` : 4,89:1. Cela complète la règle de la charte (« X sur X-soft ») pour l'or.

### T6 (Faible, S) Couleurs hors tokens dans les primitives
- Preuve : `bg-white` dans 5 primitives, `text-white` sur le bloc bilan, `text-gray-200` et `dark:text-gray-600` dans le spinner (§1). Aucun thème sombre n'est défini (`front-conventions`), la classe `dark:` est donc morte.
- Correctif : `bg-white` → `bg-card` (même valeur aujourd'hui, mais suit le token) ; pastille du switch `bg-card` ; `text-white` → `text-primary-foreground` (crème sur bleu, 5,16:1) ; spinner `text-border` et `fill-brand`, sans `dark:` (V11).

### T7 (Faible, S) Voile noir à 80 %
- Preuve : `dialog.tsx:24`, `alert-dialog.tsx:21` (mesuré `rgba(0,0,0,0.8)`). Noir pur hors palette, et presque opaque : la grille de l'agenda disparaît derrière le dialogue de séance qui la concerne.
- Correctif : `bg-foreground/50` (marine). Pas de nouveau token.

### T8 (Faible, S) Ombres
- Preuve : `shadow-right-md` et `shadow-bottom-md` inutilisés et invalides (`;` dans la valeur, `tailwind.config.ts:21-22`) ; `shadow-inset` utilisé une fois, en gris neutre ; 12 usages d'ombres Tailwind par défaut (noires) à côté des deux ombres de marque (§2).
- Correctif : supprimer les trois ombres personnalisées ; surfaces flottantes (menus, popover, liste du select, infobulle, time-picker) en `shadow-lift` ; champs sans ombre (`shadow-sm` retiré) ou en `shadow-card`. Deux niveaux en tout : `card` au repos, `lift` en hauteur.

### T9 (Faible, S) Rayons hors échelle
- Preuve : 15 `rounded-xl` (12 px) pour les cartes et tableaux, non reliés à `--radius` ; `rounded-2xl` sur `Textarea`.
- Correctif : ajouter `xl: 'calc(var(--radius) + 2px)'` dans `borderRadius` de `tailwind.config.ts` (même rendu, un seul réglage), et documenter : `md` contrôles, `lg` dialogues et menus, `xl` cartes, `full` pastilles. `Textarea` passe à `md` (T11).

### T10 (Faible, S) Doublons et inutilisés
- `--background-light` / `backgroundLight` : alias exact de `background`, 2 usages (`time-picker.tsx:42-43`). Remplacer par `from-background` et supprimer l'alias (`globals.css:24`, `tailwind.config.ts:25`).
- Variante `confirm` de `Button` : identique à `default`, 0 usage. Supprimer.
- Taille `lg` de `Button` : 0 usage. La garder si V3 ou V15 en a besoin pour les cibles tactiles de 44 px, sinon supprimer.
- `chart-3` à `chart-5` : 0 usage. Les garder seulement si la légende de V4 en utilise.
- `secondary` et `accent` ont la même valeur : ne pas fusionner (deux rôles), mais noter que `secondary/70` au survol devient plus clair que le fond de survol des autres boutons.

### T11 (Moyenne, S) `Textarea` à part
- Preuve : pas de bordure, `shadow-inset` gris, `rounded-2xl`, `min-h-[240px]` (`textarea.tsx:12`) ; les trois appelants corrigent à la main (`bg-card`, `min-h-32`, `min-h-[200px]`).
- Correctif : mêmes classes de base qu'`Input` (`rounded-md border border-input bg-card px-3 py-2`), `min-h-24` par défaut. Avec T1 et T3, le champ de note aura le même focus et la même erreur que les autres.

### T12 (Moyenne, S) Désactivé utilisé comme lecture seule
- Preuve : la fiche patient affiche ses données en champs `disabled` (`patient-form.tsx:81-145`), donc à 50 % d'opacité : 3,09:1 (V9). WCAG exempte les composants désactivés, mais ici l'information principale de l'écran est présentée comme indisponible.
- Correctif au niveau des primitives : un style `read-only:` dans `Input` (`read-only:bg-muted read-only:border-transparent`, opacité pleine), et la fiche patient passe `readOnly` au lieu de `disabled` hors édition. `opacity-50` reste réservé aux vrais états désactivés.

### T13 (Faible, S) Survol incohérent
- Preuve : aucun survol sur `Input`, `Select`, `NativeSelect`, `Checkbox`, `Switch` ; les boutons et le badge de facturation montent d'1 px ; `ghost` et `link` ne montent pas ; `destructive` ne prend pas `shadow-lift`.
- Correctif : champs `hover:border-foreground/40` (une fois T4 décidé) ; `destructive` comme `default` (`hover:shadow-lift`) ; le badge ne monte plus (T15).

### T14 (Faible, S) Boutons des dialogues
- Preuve : « Annuler » en `link` dans `AlertDialogCancel` (`alert-dialog.tsx:120`), `seance-create-modal.tsx:400` et `note-modal.tsx:84`, mais en `secondary` dans `patient-create-modal.tsx:65`. « Enregistrer » est en `secondary` dans `note-modal.tsx:87`, alors que l'action principale est marine partout ailleurs. `front-conventions` fixe : « Annuler » en `link`, action principale à droite.
- Correctif : `patient-create-modal.tsx:65` en `variant="link"` ; `note-modal.tsx:87` sans variante (marine) et dans un `DialogFooter`.

### T15 (Moyenne, M) Badges : créer la primitive
- Preuve : quatre implémentations (§4), deux formes (avec et sans point), un `button` qui ressemble à une étiquette, une pilule à 4,39:1, couleurs à double sens (B16, V7), retour à la ligne (V6).
- Correctif : `components/ui/badge.tsx`, avec `cva` comme `button.tsx` (variantes de la charte : `info` brand, `warning` or avec `gold-foreground`, `success`, `danger`, `neutral` `foreground/80` sur `muted`), `whitespace-nowrap`, point optionnel. La pilule « Facturée » passe en `neutral` (7,06:1). Le badge de facturation reste un lien, avec une flèche ou un soulignement au survol au lieu du saut d'1 px. `front-conventions` demande d'étendre les primitives plutôt que d'en créer, mais aucune n'existe ici, et les quatre copies justifient la création.

### T16 (Moyenne, M) Facture et e-mail hors palette
- Preuve : 26 hex dans `invoice-styles.ts` et 20 dans `email-template.tsx` (§1) ; hormis le blanc, aucun ne vient de la palette. Les écarts de forme (emojis, dégradé, faux bouton) sont déjà listés en B20 à B32.
- Correctif : remplacer selon cette table, sans token (CSS embarqué) mais avec des constantes nommées en tête de chaque fichier, comme `TEXT_COLOR` dans l'e-mail.

| Actuel | Rôle | Remplacer par |
|---|---|---|
| `#333`, `#333333`, `#374151` | texte | `#1D2734` |
| `#666`, `#5a5a5a`, `#6b7280`, `#9ca3af` | texte secondaire | `#676D74` |
| `#e5e7eb`, `#e3e8ff`, `#bbf7d0`, `#fed7aa` | traits, bordures | `#E0DDD2` |
| `#f8f9fa`, `#f8f9ff`, `#f9fafb`, `#f3f4f6`, `#f0fdf4`, `#fff7ed` | fonds de blocs | `#F6F5EE` ou blanc |
| `#667eea`, `#4c51bf`, `#764ba2`, `#e8eaff` | accent violet | `#306AA1` (titres, filet), ou marine pour le nom du praticien |
| `#16a34a` | total en vert | `#1D2734`, en gras |
| `#ea580c`, `#d97706`, `#fef3c7` | titres et badge orange, jaune | `#1D2734` ; badge en `#8B6118` sur `#F9F1DC` |
| `#fff`, `#ffffff`, `white` | fond | inchangé |

### T17 (Faible, S) Or sur piste claire
- Preuve : jauge « Séances facturées » `gold` sur `muted` à 1,70:1 ; segment or du donut à 2,02:1 sur blanc.
- Correctif : la jauge est doublée par son pourcentage écrit, ce qui suffit ; garder l'or pour la cohérence avec l'agenda. Pour le graphique, la légende chiffrée de V4 compense. Ne rien changer avant V4.

## Ordre conseillé

1. T1, T2, T3 : une PR sur `input.tsx`, `textarea.tsx`, `select.tsx`, `native-select.tsx`, `checkbox.tsx`, `switch.tsx`, `dialog.tsx`. Accessibilité clavier et erreurs, risque faible.
2. T5, T6, T7, T8, T10 : nettoyage des tokens (`globals.css`, `tailwind.config.ts`, primitives). Aucun changement visible attendu, sauf le voile (T7).
3. T4 puis T13 : décision visuelle sur `--input`, à valider à l'œil.
4. T11, T12, T14 : primitives et dialogues, avec V9 et V15.
5. T15 : primitive de badge, avec V6, V7 et B16.
6. T16 : avec la refonte de la facture et de l'e-mail (B20 à B32).

Fichiers communs à surveiller dans le plan (prompt 4) : `input.tsx` (T1, T3, T4, T6, T12, T13), `select.tsx` et `native-select.tsx` (T2, T3, T6), `tailwind.config.ts` (T5, T8, T9, T10), `app/globals.css` (T4, T5, T10).
