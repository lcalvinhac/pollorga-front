# Charte de marque Pollorga

Version 0.1, 2026-12-17. Rédigée à partir de l'existant : `app/globals.css`, `tailwind.config.ts`, `app/layout.tsx`, le skill `front-conventions` et les textes de l'interface, de la facture et de l'e-mail. Règles communes : `docs/ui-upgrade-prompts.md`.

`CLAUDE.md` et `front-conventions` priment sur ce document. Les tokens restent définis dans `app/globals.css` et `tailwind.config.ts` : ce document les décrit, il n'en est pas la source. Ne pas lancer `sync-brand-to-tokens.cjs`.

## Décisions prises

| Question | Décision | Conséquence |
|---|---|---|
| Garde-t-on la palette, tirée du logo placeholder « Logoipsum » ? | **Oui, à titre provisoire** | Elle est documentée telle quelle. Elle sera revue avec le logo au prompt 5 (U29). D'ici là, aucune nouvelle couleur. |
| Trois adjectifs | **Rassurant, chaleureux, sobre** | Voir « Personnalité ». |
| La facture et l'e-mail portent-ils Pollorga ou le praticien ? | **Le praticien**, palette Pollorga sobre, « Pollorga » au plus en mention discrète de pied de page | Voir « Documents envoyés aux patients ». |

Pour qui : un ou une praticienne en libéral (paramédical), qui gère seul son cabinet, utilise l'application entre deux séances sur un ordinateur portable et consulte l'agenda sur son téléphone (persona `.audit/personas/solo-practitioner.md`). Ses patients ne voient que la facture et l'e-mail.

## 1. Personnalité

| Adjectif | C'est | Ce n'est pas |
|---|---|---|
| **Rassurant** | Des chiffres justes et expliqués, une confirmation avant chaque action irréversible, qui nomme ce qu'elle supprime ou envoie. Un message d'erreur qui dit quoi faire. | Des pourcentages sans base, des succès claironnés, une action qui part sans prévenir. |
| **Chaleureux** | Le fond crème, un vouvoiement simple, des phrases humaines (« Aucun patient pour l'instant »). L'e-mail parle au nom du praticien, à la première personne. | Familier, tutoiement, emojis, enthousiasme marketing (« Super ! »). |
| **Sobre** | Une couleur d'action (marine), peu d'effets, l'information d'abord. L'outil s'efface derrière le travail du praticien. | Dégradés, ombres portées marquées, illustrations 3D, couleurs vives sans fonction. |

## 2. Couleurs

Palette provisoire (voir « Décisions »). Valeurs HSL dans `app/globals.css:22-62` ; hexadécimaux calculés depuis ces valeurs.

### Palette de base

| Rôle | Token | Hex | Usage |
|---|---|---|---|
| Encre, action principale | `foreground`, `primary` | `#1D2734` | Texte courant, titres, bouton principal, élément actif de la navigation, séance de suivi dans l'agenda |
| Fond de page | `background` | `#F6F5EE` | Fond de toutes les pages. Crème, jamais blanc pur |
| Surface | `card`, `popover` | `#FFFFFF` | Cartes, tableaux, dialogues, menus |
| Teinte calme | `secondary`, `accent`, `muted` | `#EAE7DC`, `#EEEBE2` | Bouton secondaire, survol, en-têtes de tableau, squelettes |
| Texte secondaire | `muted-foreground` | `#676D74` | Descriptions, aides de champ, métadonnées |
| Bleu Pollorga | `brand` / `brand-soft` | `#306AA1` / `#E7F0F8` | Liens, focus, séance de bilan, information |
| Or | `gold` / `gold-soft` | `#DFB03A` / `#F9F1DC` | Séance de suivi (liseré, pastille), attente, progression de la facturation. **Jamais en texte** |
| Succès | `success` / `success-soft` | `#2A6F4F` / `#E2F3EB` | Payé, terminé, confirmation |
| Rouge | `destructive` / `destructive-soft` | `#AE2929` / `#FAEAEA` | Suppression, erreur, retard de paiement |
| Traits | `border` / `input` | `#E0DDD2` / `#D3D0C5` | Séparateurs, contours de champs |
| Graphiques | `chart-1` à `chart-5` | bleu, or, marine, vert, rouge | Mêmes sens que ci-dessus : bleu = payé, or = facturé |

### Paires validées (contraste WCAG)

| Texte | Fond | Ratio | Verdict |
|---|---|---|---|
| `foreground` | `background` / `card` | 13,8 / 15,1 | Tout usage |
| `muted-foreground` | `background` / `card` | 4,8 / 5,2 | Texte secondaire, 12 px au moins |
| `muted-foreground` | `muted` | 4,4 | **Insuffisant** pour du texte normal (en-têtes de tableau en 12 px) : à corriger au prompt 3 |
| `brand` | `card` / `background` / `brand-soft` | 5,7 / 5,2 / 4,9 | Liens et badges |
| blanc | `brand` | 5,7 | Bloc de bilan dans l'agenda |
| `hsl(38 70% 32%)` (`#8B6118`) | `gold-soft` | 4,9 | Texte des badges or ; aujourd'hui codé en dur (`patient-status.tsx:22`), à promouvoir en token au prompt 3 |
| `gold` | `card` | 2,0 | **Jamais pour du texte** ; liseré, pastille, barre de progression seulement |
| `gold` | `foreground` | 7,5 | Liseré or sur bloc marine : correct |
| `success` | `success-soft` / `card` | 5,2 / 6,0 | Badges, texte |
| `destructive` | `destructive-soft` / `card` | 5,7 / 6,7 | Badges, messages d'erreur |
| `input` (contour) | `card` | 1,5 | Sous les 3:1 attendus pour le contour d'un champ : à examiner au prompt 3 |

### Règles

- Une couleur, un sens, partout : bleu = information et bilan ; or = en attente d'une action et suivi ; vert = fait (payé, terminé) ; rouge = danger ou retard ; neutre = sans objet. Une même couleur ne désigne pas deux états différents sur une même ligne.
- Un statut ne repose jamais sur la couleur seule : un libellé l'accompagne toujours.
- Badges et statuts : paire `X` + `X-soft` (texte foncé sur fond clair).
- Une seule action principale marine par zone ; les autres en `outline`, `secondary` ou `link`.
- Pas de couleur codée en dur dans les composants (`#667eea`, `bg-blue-500`, `text-gray-200`), sauf dans la facture et l'e-mail, qui reprennent les hex ci-dessus.
- Pas de thème sombre.

## 3. Typographie

| Usage | Police | Graisse | Taille et classes |
|---|---|---|---|
| Interface | Hanken Grotesk (`font-sans`, `app/layout.tsx:7`) | 400 à 700 | Corps `text-sm` (14 px) ; 16 px dans les champs |
| Titre de page | Hanken Grotesk | 600 | `text-2xl font-semibold tracking-tight` (`PageHeader`) |
| Titre de section ou de carte | Hanken Grotesk | 600 | `text-lg` ou `text-base` |
| Libellé de champ, aide | Hanken Grotesk | 500 / 400 | `text-xs` (12 px), jamais en dessous |
| Heures, dates, montants en colonne | DM Mono (`font-mono`) ou classe `tabular` | 400 / 500 | Chiffres alignés ; DM Mono pour les heures de l'agenda et les dates des listes |

- Taille minimale : 12 px pour tout texte lisible. Les 10 et 11 px de l'agenda sont des écarts (voir I14).
- Majuscule en début de phrase seulement (« Votre facture », pas « Votre Facture »). Les petites capitales des en-têtes de tableau sont un style CSS, pas du texte en majuscules.
- Interligne : celui de Tailwind par défaut (1,5 pour le corps).
- Facture et e-mail : Hanken Grotesk n'y est pas garantie. Pile de repli : `"Hanken Grotesk", "Helvetica Neue", Arial, sans-serif` ; chiffres en `font-variant-numeric: tabular-nums`.

### Typographie française

- Espace insécable avant `:` `;` `?` `!` et à l'intérieur des guillemets : « Date : 17/12/2026 ».
- Guillemets français « » dans l'interface et les documents.
- Dates `17/12/2026` ou « jeudi 17 décembre » ; heures `14:00` (convention de l'application) ; montants `1 234 €` (espace fine insécable, symbole après).
- Pas de points de suspension pour adoucir un message (« La note n'a pas pu être ajoutée… ») ; on les garde pour un état en cours (« Chargement… », caractère `…`).

## 4. Logo

- Logo (choisi au prompt 5, le 2026-12-17) : monogramme « P » crème dans un carré marine arrondi (rayon 15/64), avec un point or dans la boucle. `public/logo.svg` (barre latérale, 36 px), `app/icon.svg`, `app/favicon.ico` (16, 32, 48 px) et `app/apple-icon.png` (180 px, carré plein). Sur fond marine, inverser : carré crème, P marine. Le point or reste or. Pas d'autre couleur, pas de texte dans le symbole ; le nom « Pollorga » s'écrit à côté, en Hanken Grotesk semi-gras.
- La palette provisoire est confirmée par ce logo : il n'emploie que le marine, le crème et l'or.
- Dans l'application : affiché à 36 px dans la barre latérale (`org-sidebar.tsx:28`), avec le nom « Pollorga » à côté ; ne pas l'ajouter à d'autres surfaces (facture, e-mail, connexion). La facture et l'e-mail portent l'identité du praticien (§8).
- Supports de communication qui présentent Pollorga aux praticiens (réseaux sociaux, présentations) : le logo y est autorisé, toujours accompagné du nom, sur fond crème de préférence (inversé sur marine). Référence retenue le 2026-12-18 : la bannière LinkedIn « Crème » (`assets/banners/linkedin-pollorga/creme.html`, 1584 × 396), avec le logo en 56 px, le nom en Hanken Grotesk semi-gras 30 px à 16 px du symbole, et un seul accent or (un filet). Logo et texte restent hors de la zone couverte par la photo de profil. Pas de promesse ni de certification non vérifiée (HDS, RGPD), pas de donnée patient.
- Le logo doit rester lisible en 16, 36 et 200 px, sur crème et sur marine.
- Le nom s'écrit « Pollorga », avec une majuscule, partout (y compris dans le réglage de l'application Clerk).

## 5. Ton

### Principes

- Vouvoiement, toujours. Phrases courtes, verbes d'action.
- Dire ce qui s'est passé, puis ce qu'il faut faire. Nommer l'objet (le patient, la séance, la date) quand c'est utile pour rassurer.
- Pas d'emoji, pas de point d'exclamation, pas de jargon technique (`userId`, « scission », code d'erreur).

### Selon le contexte

| Contexte | Ton | Exemple à suivre | À éviter |
|---|---|---|---|
| Bouton | Verbe à l'infinitif, objet explicite | « Ajouter une séance », « Envoyer la facture » | « OK », « Valider » seul |
| Succès (toast) | Constat bref, sans exclamation | « Séance ajoutée », « Facture envoyée à Zoé Martin » | « Email envoyé avec succès ! » |
| Avertissement | Ce qui manque et comment l'obtenir | « Sélectionnez au moins une séance » | « Aucune séance sélectionnée ! » |
| Erreur | Ce qui a échoué, puis l'action possible | « La note n'a pas été enregistrée. Vérifiez votre connexion et réessayez. » | « Erreur lors de la génération de la facture », « … » final |
| Confirmation destructive | Nommer l'objet, bouton au même verbe | « Supprimer la séance de Zoé Martin du 14/12 à 17:00 ? » → « Supprimer » | « Êtes-vous sûr ? » → « Confirmer » |
| État vide | Ce qu'il n'y a pas, puis la prochaine étape | « Aucun patient pour l'instant. Ajoutez votre premier patient pour planifier ses séances. » | Écran blanc, illustration seule |
| E-mail au patient | Voix du praticien, « je », vouvoiement, chaleureux et bref | « Bonjour, vous trouverez ci-joint votre facture pour les séances de décembre 2026. Pour toute question, répondez simplement à cet e-mail. » | « 👋 Bonjour ! », « Votre praticien », faux bouton |

## 6. Vocabulaire

| Terme retenu | Définition | Ne pas utiliser |
|---|---|---|
| **séance** | Un rendez-vous avec un patient, de type suivi ou bilan | rendez-vous, rdv, consultation, session |
| **suivi**, **bilan** | Les deux types de séance | « séance normale » |
| **séance écourtée** | Séance dont une partie est reportée à un autre créneau | scinder, scission, découper, split |
| **patient** / **patientèle** | La personne suivie ; l'ensemble des patients | client, dossier |
| **agenda** | La vue des séances par semaine ou par jour | calendrier, planning |
| **facturation** | La section et l'activité | billing |
| **facture** | Le document PDF envoyé | note d'honoraires (sauf décision contraire) |
| **facturée**, **payée** | États d'une séance | « réglée » pour l'un et « payée » pour l'autre |
| **paiement direct** | Le patient paie à chaque séance, sans facture mensuelle | règlement direct (pour le même réglage) |
| **note de séance** | Le texte clinique attaché à une séance | commentaire, observation |
| **e-mail** | Le courrier électronique, avec trait d'union, minuscule en milieu de phrase | email, mail, Email |
| **praticien** / **praticienne** | L'utilisateur de l'application | utilisateur, docteur |

Actions récurrentes : « Ajouter » pour créer (séance, patient, note), « Modifier », « Supprimer », « Déplacer ». Un même objet garde le même verbe sur le bouton, le titre du dialogue et le toast.

## 7. Icônes

- Bibliothèque unique : `lucide-react` (0.525.0). Pas d'autre jeu d'icônes, pas d'emoji, ni dans l'interface ni dans la facture ou l'e-mail.
- Tailles : 16 px (`size-4`) dans les boutons et menus, 18 px dans la barre latérale, 20 px dans la barre du bas. Trait par défaut.
- Une icône à côté d'un libellé est décorative (`aria-hidden`, comportement par défaut de lucide) ; une icône seule porte un `aria-label`.
- Un concept, une icône :

| Concept | Icône | Remarque |
|---|---|---|
| Accueil, agenda, patients, paramètres | `House`, `Calendar`, `Stethoscope`, `Settings` | En place |
| Facturation | `ReceiptEuro` (existe en 0.525.0) | Remplace `Receipt`, qui affiche un « $ », et `HandCoins` |
| Ajouter une séance | `CalendarPlus` | En place |
| Modifier | `Pencil` | Partout, y compris « Modifier les informations personnelles » |
| Supprimer | `Trash2` | Partout |
| Retour | `ArrowLeft` | En place |
| Déplacer, écourter une séance | à choisir au prompt 3 | `Shuffle` évoque le hasard |

- Illustrations : vectorielles, légères (quelques Ko), dans la palette, un seul style pour l'accueil et les états vides. Pas de captures d'écran, pas de rendu 3D, pas de texte en anglais. Remplacement au prompt 5.

## 8. Documents envoyés aux patients

La facture PDF et l'e-mail sont les seules surfaces vues par les patients. Ils portent **l'identité du praticien**, dans une mise en page Pollorga sobre.

- En-tête : nom, profession, adresse, e-mail de contact, SIRET et ADELI ou RPPS du praticien (déjà lus depuis le profil, `invoice-template.ts:46-72`). Pas de logo Pollorga.
- Couleurs : texte `#1D2734`, texte secondaire `#676D74`, traits `#E0DDD2`, fonds de blocs `#F6F5EE` ou blanc, accent unique `#306AA1` pour les titres ou filets. Pas de vert, d'orange ni de violet décoratifs ; pas de dégradé ni d'ombre.
- Le total est le seul élément mis en avant (graisse, taille), sans couleur de succès.
- Mention Pollorga facultative, en pied de page, en texte secondaire de 12 px : « Facture établie avec Pollorga ».
- E-mail : signé du nom et de la profession du praticien ; l'invitation à répondre est une phrase, pas un faux bouton.

## 9. À faire / à ne pas faire

| À faire | À ne pas faire |
|---|---|
| Utiliser les tokens sémantiques et les paires `X`/`X-soft` | Coder une couleur en dur hors facture et e-mail |
| Une action marine par zone | Plusieurs boutons principaux côte à côte |
| Nommer l'objet dans les confirmations et les toasts | « Êtes-vous sûr ? », « Confirmer » pour une suppression |
| Vouvoyer, phrases courtes, sans exclamation | Emojis, tutoiement, « avec succès ! » |
| Garder le même mot pour la même chose (tableau 6) | Alterner email, e-mail et mail, écourtée et scindée |
| Accompagner chaque couleur de statut d'un libellé | Coder un statut par la seule couleur |
| Respecter la typographie française (espaces, guillemets, `€`) | « Date: », « Sous-total: », « FACTURE » en capitales dans le texte |
| Illustrations vectorielles légères dans la palette | Images raster de plusieurs Mo, captures d'écran, 3D |
| Facture et e-mail à l'identité du praticien | Facture violette, e-mail en dégradé |

## 10. Écarts constatés (non corrigés)

Numérotés B1, B2... Chaque écart renvoie à la règle concernée. Les écarts déjà décrits dans `.audit/reports/2026-12-17-visual-audit.md` y sont renvoyés (Vn) au lieu d'être répétés.

### Interface

| ID | Écart | Où | Règle |
|---|---|---|---|
| B1 | ~~Logo placeholder « Logoipsum » dans la barre latérale~~ Corrigé au prompt 5 (monogramme P) | `public/logo.svg`, `org-sidebar.tsx:28` | §4 (U29, prompt 5) |
| B2 | Nom d'application « pollorga » en minuscules et apparence Clerk par défaut sur la connexion | réglage Clerk ; `providers/convex-client-provider.tsx:19` | §4, V16 |
| B3 | Illustrations raster : `note.svg` de 8 Mo (presse-papiers 3D violet), captures de l'ancienne interface en anglais sur l'accueil | `public/*.svg` | §7, V1, V10 |
| B4 | « Paiement direct » dans la facturation, « Règlement direct » sur la fiche patient, pour le même réglage | `facturation/page.tsx:325`, `components/patient-form.tsx:150` | §6 |
| B5 | « Séance écourtée ? » dans le menu, « Séance scindée avec succès ! » dans le toast | `seance-actions.tsx:171` et `:118` | §6 |
| B6 | « email », « Email », « mail » et « e-mail » selon les écrans | `facturation/[patientId]/page.tsx:448`, `:470`, `:349` ; `settings/page.tsx:29` | §6 |
| B7 | « Dernier rdv. » en en-tête de colonne | `_components/patients-list.tsx:86` | §6 |
| B8 | « Nouvelle séance » sur le bouton, « Ajouter une séance » en titre du dialogue ; « Ajouter un patient » ouvre « Informations personnelles » | `agenda.tsx:270`, `patient-create-modal.tsx:60` | §6 (même verbe du bouton au toast) |
| B9 | Points d'exclamation dans 17 toasts de succès ou d'avertissement (« Patient ajouté ! », « Aucune séance sélectionnée ! ») | `grep -rn 'toast\.' app components` | §5 |
| B10 | Erreurs qui finissent par « … » ou commencent par « Erreur lors de », sans action proposée | `facturation/[patientId]/page.tsx:226`, `patients/components/patient-notes.tsx`, `_components/last-seance.tsx`, `seance-actions.tsx:102-108` | §5 |
| B11 | Accord : « Les informations du patient ont été mise à jour ! » | `patients/[patientId]/page.tsx:66` | §5 |
| B12 | « Vérification... » et « Chargement... » en trois points, « Chargement… » ailleurs | `components/time-slot-status.tsx:23`, `seance-create-modal.tsx:266` | §3 |
| B13 | Icône de la facturation avec un « $ » (`Receipt`), et `HandCoins` pour la même section dans le menu d'une séance | `user-menu.tsx:12`, `seance-actions.tsx:142` | §7 |
| B14 | `ClipboardPlus` (« ajouter ») sur « Modifier les informations personnelles » | `patients/[patientId]/page.tsx:124` | §7 |
| B15 | `Shuffle` pour « Déplacer la séance » | `seance-actions.tsx:163` | §7 |
| B16 | Couleurs de statut à double sens (bleu = Actif et À facturer, or = En attente et Paiement partiel) | `patient-status.tsx:7-26`, `seance-status.tsx:53-57` | §2, V7 |
| B17 | Texte en 10 et 11 px dans l'agenda | `seance.tsx:60-63`, `agenda.tsx:315` | §3, V14 |
| B18 | Couleurs codées en dur : `text-gray-200` du spinner, `hsl(38_70%_32%)` des badges or | `components/auth/loading.tsx:30`, `patient-status.tsx:22`, `seance-status.tsx:56` | §2, V11 |
| B19 | `muted-foreground` sur `muted` à 4,4:1 (en-têtes de tableau) ; contour des champs à 1,5:1 | `app/globals.css:37-38`, `:52` | §2 (prompt 3) |

### Facture (`app/api/generate-invoice/`)

| ID | Écart | Où | Règle |
|---|---|---|---|
| B20 | ~~Violet `#667eea` pour le nom du praticien, le filet d'en-tête et l'en-tête du tableau ; `#4c51bf` pour le bloc patient~~ Corrigé en 25.1 | `invoice-styles.ts:28`, `:33`, `:68`, `:100` | §8 |
| B21 | ~~Blocs décoratifs vert (total), orange (paiement), jaune (badge)~~ Corrigé en 25.1 | `invoice-styles.ts:78-88`, `:120-162` | §8 |
| B22 | ~~Police « Segoe UI » et repli Windows, sans rapport avec Hanken Grotesk~~ Corrigé en 25.1 | `invoice-styles.ts:10` | §3 |
| B23 | ~~Emojis 📧 et 💳~~ Corrigé en 25.1 | `invoice-template.ts:99`, `:156` | §7 |
| B24 | ~~Typographie : « Date: », « Période: », « Patient: », « Sous-total: », « TOTAL À PAYER: » sans espace insécable ; « FACTURE » et « Nouveau Patient » en capitales ; `${totalAmount} €` sans format français pour les milliers~~ Corrigé en 25.1 | `invoice-template.ts:103-150` | §3 |
| B25 | ~~Ombre et survol de ligne (`tr:hover`) dans un document imprimé~~ Corrigé en 25.1 | `invoice-styles.ts:94`, `:116-118` | §8 |

### E-mail patient (`app/api/send/`)

| ID | Écart | Où | Règle |
|---|---|---|---|
| B26 | ~~En-tête en dégradé violet `#667eea` → `#764ba2`, conteneur avec ombre~~ Corrigé en 25.2 | `email-template.tsx:15`, `:66-73` | §8 |
| B27 | ~~Emojis 👋 💬 📋 📧~~ Corrigé en 25.2 | `email-template.tsx:103`, `:116`, `:127`, `:165` | §5, §7 |
| B28 | ~~Faux bouton « Répondre à cet email » (un `div`, pas un lien)~~ Corrigé en 25.2 | `email-template.tsx:155-166` | §8 |
| B29 | ~~Signature « Votre praticien » au lieu de la profession ; « Bonjour ! » et « Je suis là pour vous aider »~~ Corrigé en 25.2 | `email-template.tsx:104`, `:153`, `:198` | §5 |
| B30 | ~~« Votre Facture » (majuscule) dans l'en-tête ; objet « Votre facture - décembre 2026 » avec un tiret simple~~ Corrigé en 25.2 | `email-template.tsx:84`, `app/api/send/route.ts:123` | §3 |
| B31 | ~~Encadrés colorés bleu, orange et vert, chacun avec sa propre couleur de titre~~ Corrigé en 25.2 | `email-template.tsx:100-140` | §8 |
| B32 | ~~« email » sans trait d'union dans le texte envoyé (« La facture est jointe à cet email »)~~ Corrigé en 25.2 | `email-template.tsx:131`, `:165` | §6 |

## Suite

- Prompt 3 (design system) : B16 à B19, tokens de texte or et de contour, badge unique.
- Prompt 5 : B1, B3, et révision de la palette provisoire avec le logo.
- Plan (prompt 4) : B4 à B15 et B20 à B32 peuvent se regrouper en trois petites PR : textes de l'interface, facture, e-mail. B20 à B25 (facture) corrigés en 25.1, B26 à B32 (e-mail) en 25.2 ; mise en page d'impression de la facture et de l'e-mail en 25.3.
