---
name: rdv-flow
description: Fonctionnement de la prise de rendez-vous (création, récurrence, conflits de créneau, déplacement, découpage de séance) et de l'envoi des e-mails (facture PDF via Resend) dans pollorga-front, avec les cas limites connus. À utiliser avant de modifier convex/seance.ts, seance-create-modal.tsx, facturation/[patientId]/page.tsx ou app/api/*.
---

# Prise de rendez-vous et envoi d'e-mails

Ce document décrit le code **tel qu'il est**, y compris ses défauts. Les points marqués ⚠️ sont des comportements réels à connaître avant de toucher au flux. Ne pas les « corriger » en passant sans que ce soit demandé, mais ne pas s'appuyer dessus comme s'ils étaient fiables.

Vocabulaire : un rendez-vous = une **séance** (table Convex `seances`). Types : depuis l'étape F2.4, `seances.type` est un libellé libre (`v.string()`), celui d'un tarif du compte (table `tariffs`) ; les types historiques sont `Suivi`, `Bilan`, `Bilan d'évolution`. Chaque tarif a une catégorie `bilan` ou `suivi` (`category`, facultative : sans elle, un forfait est un bilan et un prix par durée un suivi, `tariffCategoryOf` de `lib/pricing.ts`) qui donne la couleur de la séance (bleu ou or, hook `useSeanceCategory`).

## Modèle de données (`convex/schema.ts`)

- `seances` : `patientId`, `userId`, `date` (`YYYY-MM-DD`, string), `time` (`HH:mm`, string), `duration` (minutes, **number**, entier > 0 ; ancienne chaîne convertie à l'étape 5.4, voir `convex/migrateSeanceDuration.ts`), `type`, `isBilled`, `isPayed`, `split?` (`{ role: "original", partId }` ou `{ role: "part", originalId }`, absent si non scindée ; a remplacé `isSplitted`/`parentSeanceId`/`childSeanceId` à l'étape 5.5, voir `convex/lib/split.ts` ; `npx convex run migrateSeanceSplit:auditSeanceSplits` vérifie la cohérence des liens). Index : `by_patient_by_date`, `by_user_date`, `by_user_patient_date`.
- `patients` : `firstName`, `lastName`, `email`, `DoB`, `status`, `directPayment`, `userId`.
- `notes` : rattachées à `patientId` + `seanceId`.

## 1. Création d'une séance

Fichiers : `components/modals/seance-create-modal.tsx` (UI), `store/use-seance-modal.ts` (état du formulaire, Zustand), `convex/seance.ts` → `create`.

1. L'utilisateur choisit patient (sauf si `patientId` est passé en prop), type, durée, date, heure.
2. Les types proposés sont ceux des tarifs **actifs** du compte (`api.tariffs.for_pricing`, archivés exclus). Un type à prix forfaitaire (Bilan, Bilan d'évolution) force la durée à `BILAN_DURATION` = `150` (2h30) ; un type tarifé par durée propose ses durées (Suivi : `30` ou `45`), choisie d'office s'il n'y en a qu'une. `seance.create` refuse un type sans tarif actif, ou une durée sans tarif pour un type tarifé par durée (`assertBookable`, `convex/lib/tariffs.ts`) ; un forfait accepte toute durée. Le serveur refuse toute durée qui n'est pas un entier strictement positif (`assertValidDuration`, `convex/lib/duration.ts`).
3. La date et l'heure ont une **source unique** : l'état local de la modale (le store Zustand ne porte que type, durée et récurrence). À chaque ouverture, elles repartent de `defaultDate` / `defaultTime` (créneau cliqué dans l'agenda). Dès que date, heure et durée sont renseignées (et à chaque changement), le hook partagé `useTimeSlotCheck` (`hooks/use-time-slot-check.ts`) appelle `api.seance.check_time_slot` (mutation utilisée comme lecture) avec ces valeurs ; les réponses obsolètes sont ignorées. États : `checking` (« Vérification... »), `free`, `conflict` (affiche `[début-fin] - Nom` et désactive « Enregistrer »), `error`. `free` et `conflict` peuvent porter un `warning` (F4.2, voir plus bas).
4. À la soumission, la modale **vérifie toutes les dates** (récurrence incluse : hebdomadaire +1 semaine, bihebdomadaire +2, 2 à 56 occurrences) avec `check_time_slot`. Au moindre conflit (hors dates sautées pour fermeture, F4.2) : toast d'erreur listant les dates, **aucune séance créée**. Sinon, création date par date avec `api.seance.create`.
5. Si une création échoue malgré tout (conflit concurrent, réseau), la boucle s'arrête et le toast indique `X/N séance(s) créée(s)`, la date en échec et le motif (et les dates sautées pour fermeture, s'il y en a). Pas de rollback des séances déjà créées.
6. Trigger Convex (`convex/lib/triggers.ts`) : à l'insertion, le patient passe en `status: "active"` ; à la suppression de sa **dernière** séance il repasse en `"pending"`. `isPayed` est initialisé à `patient.directPayment`.

### Horaires d'ouverture et fermetures (F4.2)

`practitioners.workingHours` (facultatif : une plage `{ weekday 1-7, start, end }` par jour ouvert ; absent = aucune restriction ; un tableau vide est refusé) et la table `unavailability` (fermetures en jours entiers, `from`/`to` inclus, `label`), gérés dans la section « Horaires et fermetures » de `/settings` (`convex/unavailability.ts`, `practitioners.set_working_hours`). Dans le formulaire de fermeture, une date de fin partiellement saisie bloque l'ajout (`DateSelect` signale la saisie incomplète par `onIncompleteChange`) ; une date de fin vide (bouton « Effacer la date de fin ») vaut « un seul jour ». Règles pures dans `convex/lib/unavailability.ts` (`slotWarning`, `slotWarningMessage`). L'agenda (`agenda.tsx` charge fermetures et horaires, `day.tsx` ombre) ombre les jours fermés et les heures hors horaires, à l'échelle de la grille (1rem par quart d'heure), sans bloquer le clic. `check_time_slot` renvoie un champ `warning` (`closed`, `closed_weekday`, `outside_hours`) **qui n'est jamais bloquant** : `TimeSlotStatus` l'affiche dans les trois modales. `create` ne contrôle ni fermetures ni horaires. Dans une récurrence, la modale de création saute les dates de fermeture (jamais la première, choisie par l'utilisateur ; la modale l'a signalée si la vérification a abouti) et les liste dans un toast.

### Règles côté serveur (`convex/seance.ts`)

- Helper `findOverlap` : chevauchement `[début, début+durée[` sur le même jour, **filtré par `userId`**, avec `excludeId` pour ignorer la séance déplacée. Utilisé par `create`, `update_date` et `check_time_slot`. Le garde-fou serveur est donc le même que celui de l'UI.
- Helper `findSplitOverlap` (scission) : `findOverlap` en excluant la séance d'origine, plus un contrôle contre la séance d'origine **raccourcie** (même début, durée restante) si la partie reportée est le même jour. Utilisé par `split_seance` et par `check_time_slot` quand `splitFromId` est fourni.
- `create`, `update_date` et `split_seance` **ne font plus de `try/catch` silencieux** : elles lèvent une `ConvexError` (message utilisateur dans `error.data`) pour un conflit, un patient/une séance introuvable ou n'appartenant pas à l'utilisateur. Côté client : `convexErrorMessage(error, message générique)` de `lib/convex-error.ts` (voir `seance-create-modal.tsx`, `seance-actions.tsx`). Toute nouvelle mutation doit suivre ce schéma ; ne jamais réintroduire un `catch` qui logue seulement.
- `check_time_slot` vérifie l'identité et ne compare qu'avec les séances de l'utilisateur. Arguments optionnels : `excludeId` (déplacement : la séance déplacée est ignorée) et `splitFromId` (scission : appartenance vérifiée par `getOwned`).
- Les modales de création, de déplacement (`update-modal.tsx`) et de scission (`split-seance-modal.tsx`) partagent `SeanceSlotFields` (date + heure), `useTimeSlotCheck` et `TimeSlotStatus`. Déplacement et scission désactivent le bouton de confirmation sur un conflit et réinitialisent leurs champs à chaque ouverture.
- `split_seance` valide l'appartenance, exige `0 < newDuration < durée de la séance` et refuse un créneau qui chevauche (`findSplitOverlap`). La modale ne propose que des durées strictement inférieures à la durée de la séance.

### Cas limites restants (création)

- Si `check_time_slot` échoue (réseau, auth) dans l'écran de saisie, la modale affiche « Impossible de vérifier la disponibilité du créneau, réessayez. » mais **laisse « Enregistrer » actif** : la soumission revérifie toutes les dates et le serveur contrôle de toute façon le chevauchement.
- Soumission sans date ou sans heure : toast d'avertissement (« Veuillez choisir une date » / « Veuillez choisir une heure »). Sans patient ou sans durée, rien ne se passe (bouton sans effet).
- Avant le choix de la durée, aucun contrôle n'est fait (créneau considéré libre dans l'UI ; le serveur, lui, contrôle toujours avec la durée envoyée).
- Pas de séances à cheval sur deux jours.
- `remove` retire le lien de scission de l'autre moitié (elle redevient une séance simple) ; le trigger `"seances"` (`convex/lib/triggers.ts`) supprime les notes de la séance. `split_seance` refuse une séance déjà scindée ; l'agenda masque alors l'action « Séance écourtée ? ». Supprimer un patient supprime ses séances, et donc leurs notes (triggers, `convex/lib/triggers.ts`).

## 2. Rappels de séance par e-mail (F4.1)

Créer, déplacer ou supprimer une séance n'envoie aucune confirmation. Seul un **rappel** part, environ 24 h avant : `convex/crons.ts` lance chaque heure `internal.reminders.sendDue` (`convex/reminders.ts`), qui envoie par l'API HTTP de Resend (variable d'environnement **Convex** `RESEND_API_KEY`) un e-mail par séance dont le début tombe dans ]maintenant + 2 h, maintenant + 24 h] (fuseau du cabinet `practitioners.timeZone`, liste fermée de `convex/lib/timeZone.ts`, absent = Europe/Paris ; calcul par règle, sans `Intl`), non annulée, sans `reminderSentAt`. Conditions : `practitioners.seanceReminders === true` (réglage « Rappels » de `/settings`, désactivé par défaut) et `patients.reminders !== false` (interrupteur du dossier patient). Destinataire : `invoiceRecipient` (responsable légal s'il a un e-mail). Contenu : date, heure, nom et adresse du praticien, e-mail de contact ; jamais le type de séance ni le nom du patient. `claim` pose `reminderSentAt` avant l'envoi (relit la séance et les réglages), `release` l'efface si Resend échoue de façon transitoire (5xx, 408, 429, réseau) ; un refus 4xx est définitif (pas de nouvel essai) ; `Idempotency-Key` par séance et créneau. `update_date` efface `reminderSentAt` quand le créneau change : la séance déplacée reçoit un nouveau rappel.

## 3. Facturation et envoi d'e-mail

Fichier : `app/(dashboard)/facturation/[patientId]/page.tsx`. Chaîne : sélection des séances → aperçu → PDF → e-mail → marquage « facturé ».

1. `handlePreview` → `POST /api/generate-invoice` `{ firstName, lastName, seances: [{ date, type, duration, isNew }] }` → `{ html }`. 400 si prénom/nom/séances manquants ; **422 si une séance n'a pas de tarif** (ex. durée issue d'un split à 15 min) : le message liste les séances concernées, et `handlePreview` affiche l'échec par un toast générique (pensez à y afficher `error`) ; **409 `Profil praticien incomplet`** si le profil (`api.practitioners.get`) manque ou est invalide : toast avec un lien vers `/settings`.
2. `handleDownload` / `handleSendEmail` → `POST /api/generate-pdf` `{ htmlContent }` → `{ pdf }` base64. `@sparticuz/chromium` si `process.env.VERCEL`, sinon `puppeteer`.
3. `handleSendEmail` → `POST /api/send` `{ patientId, date, message, pdfContent }` (l'adresse du patient est lue côté serveur via `api.patients.get_by_id`). Resend (`RESEND_API_KEY`), `from` = `billingSender(nom du praticien)` (adresse vérifiée `BILLING_EMAIL` de `lib/practitioner.ts`), `replyTo` = `contactEmail` du profil (lu par `app/api/_lib/practitioner-profile.ts`, 409 s'il est incomplet), template `app/api/send/email-template.tsx`, pièce jointe `facture_<date>.pdf`.
4. Si l'envoi réussit, **une seule mutation** `api.seance.mark_billed({ ids })` marque toutes les séances `isBilled: true` dans une transaction : tout ou rien, avec vérification du propriétaire. `isPayed` n'est pas modifié : il suit les règlements (`convex/payments.ts`, F3.1) ; renvoyer une facture ne repasse jamais une séance en « non payée ».

### Relance d'impayé : un seul chemin (F3.2)

Une relance passe toujours par `POST /api/send` `{ mode: "reminder", invoiceId }` et le composant `ReminderButton` (`app/(dashboard)/facturation/components/reminder-button.tsx`), depuis la liste « Impayés » de `/facturation` (`api.invoices.unpaid`) comme depuis `/facturation/[patientId]` (`api.invoices.reminder_status`, pour le mois des séances sélectionnées, quand la sélection contient au moins une séance déjà facturée). Montant, numéro, mois (`api.invoices.reminder_details`) et destinataire sont lus côté serveur ; l'e-mail (`reminder-email-template.tsx`) ne contient que le montant, le numéro et le mois, sans pièce jointe ; `api.invoices.mark_reminded` enregistre `lastReminderAt`. Refusée (422) sans reste dû ou si une séance du mois n'a pas de tarif. Ne pas réintroduire de relance qui renvoie le PDF de la facture.

### Tarifs : source unique

Les prix viennent de la table `tariffs` du compte (étape F2.2) : `readTariffs` (`convex/lib/tariffs.ts`) lit toutes les lignes, archivées comprises (un tarif archivé tarife toujours les anciennes séances), ou les tarifs par défaut (`PRICES` de `lib/pricing.ts`, via `defaultTariffs`) si le compte n'en a aucune. Le praticien les modifie dans la section « Tarifs » de `/settings` (étape F2.3, `convex/tariffs.ts` : `list`, `upsert`, `archive`) ; une ligne y est désignée par son type et sa durée, et la première modification d'un compte sans ligne enregistre d'abord les tarifs par défaut (`seedTariffs`). Un tarif n'est jamais supprimé, seulement archivé. Un type actif est réservable dès qu'il est enregistré (étape F2.4) ; un tarif archivé n'est plus proposé. `getSeancePrice(tariffs, type, duration, isNew)` (`lib/pricing.ts`) choisit un tarif à durée exacte avant un forfait (`duration` absente), un actif avant un archivé. `get_monthly_billing` lit les tarifs une fois par appel ; `/api/generate-invoice` les lit par `api.tariffs.for_pricing` avec le jeton de l'utilisateur, jamais depuis le corps de la requête : la page et la facture ne peuvent pas diverger. Tarifs par défaut : Bilan 160 €, Bilan d'évolution 120 €, Suivi 30 min 26 € (27 € nouveau patient), Suivi 45 min 37 € (40 € nouveau). Une séance scindée est tarifée sur sa durée initiale (d'origine + partie reportée) : `billedDuration` dans `get_monthly_billing`, durée agrégée par `seance-table.tsx` pour la facture (`monthly_seance_by_patient_id` y ajoute la partie reportée quand elle tombe un autre mois). La séance est facturée le mois de sa séance d'origine ; une partie reportée n'apparaît jamais seule. Une combinaison inconnue renvoie `null` (jamais d'exception) : la facture est refusée en 422 (« Tarif manquant pour : … »), le total mensuel compte 0 et `missingTariffCount` fait afficher « Tarif manquant » (`MISSING_TARIFF_LABEL`, `lib/billing.ts`) sur la page de facturation au lieu de 0 €.

### Cas limites restants (facturation et e-mail)

- L'envoi exige un aperçu généré **et** `patient.email` non vide ; sinon toast d'avertissement. L'e-mail n'est pas validé au format à la création du patient. Aucune séance sélectionnée : aperçu refusé.
- **Marquage non atomique avec l'e-mail** (inévitable : l'e-mail part avant). Si `mark_billed` échoue après un envoi réussi, un toast d'avertissement demande de **ne pas renvoyer** la facture ; les séances restent non facturées jusqu'à correction. Si l'e-mail échoue, rien n'est marqué : on peut réessayer sans risque.
- **« Nouveau patient » est dérivé, pas stocké.** Le tarif « nouveau » s'applique aux N premières séances du patient, N réglé dans les paramètres (`practitioners.newPatientSeanceCount`, étape F2.3 ; absent : `NEW_PATIENT_SEANCE_COUNT` = 1, `newPatientSeanceCountOf` de `lib/pricing.ts` ; 0 : aucune), tous types confondus, triées par date puis heure, hors parties reportées d'une scission. Si la première séance est un Bilan, aucun Suivi n'est au tarif « nouveau ». Règle unique dans `getNewPatientSeanceIds` (`convex/seance.ts`) : utilisée par `get_monthly_billing` et exposée par `get_new_patient_seance_ids`, que la page de facturation interroge pour envoyer `isNew` par séance à `/api/generate-invoice` (badge « Nouveau Patient » si au moins une séance l'est). La route fait confiance à ce `isNew` comme au reste du corps. Ne pas utiliser `patient.status` pour cela (cycle de vie `pending`/`active`/`completed`).
- Le libellé du mois = celui de la **première séance sélectionnée** ; des séances de plusieurs mois donnent une facture et un objet d'e-mail au libellé du seul premier mois.
- `formatMonth` (`lib/utils.ts`) renvoie le mois complet capitalisé (« Janvier »), calculé sans `new Date("YYYY-MM-DD")` (pas de décalage UTC). Le template utilise `date` tel quel dans l'en-tête et `date.toLowerCase()` dans le texte.
- Le message personnalisé est lu via `document.querySelector("textarea")` : fragile si une autre `textarea` apparaît.
- `/api/send` fait un `console.log` du payload complet (e-mail, message, PDF base64) : donnée de santé dans les logs, à retirer. Il ne valide pas ses entrées.
- `/api/generate-pdf` : une erreur de lancement du navigateur renvoie `{ error }` en 500 sans message lisible. Prévoir le délai de démarrage de Chromium sur Vercel.
- Les routes `app/api/` sont derrière `clerkMiddleware` mais ne vérifient pas que les données du corps appartiennent à l'utilisateur.

## 4. Dates et fuseaux horaires

- Les dates sont des strings `YYYY-MM-DD` construites avec `formatDate(date)` (composants **locaux**). Garder ce format partout.
- Bornes d'un mois : utiliser `monthRange(year, month)` (`{ start, end }`, `lib/time.ts`, qui s'appuie sur `endOfMonthString`), jamais `new Date(y, m, 0).toISOString()`. Ce dernier convertit en UTC : dans un environnement UTC+1/+2 (navigateur en France), minuit local tombe la veille et le 31 devient le 30. Les fonctions Convex tournent en UTC, donc l'ancien code y était correct par chance ; le helper supprime la dépendance au fuseau.
- `new Date("YYYY-MM-DD")` est interprété en UTC ; pour de l'affichage de jour, passer par `parseLocalDate` de `lib/time.ts` (comme `recurringDates`).

## Avant de modifier ce flux

- Toute mutation/query Convex doit vérifier l'identité et filtrer par `userId` (règle du CLAUDE.md) : utiliser `requireUserId` et `getOwned` de `convex/lib/auth.ts`, comme toutes les fonctions de `convex/` (aucun appel direct à `ctx.auth.getUserIdentity()` ailleurs). `getOwned` lève « Patient introuvable », « Séance introuvable » ou « Note introuvable » selon la table, et l'interface affiche ce message tel quel.
- Les mutations lèvent des `ConvexError` : l'UI doit toujours `catch` et afficher `error.data`.
- Ne jamais logger de contenu de patient, de PDF ou d'e-mail.
- Pas de tests automatisés : après modification, `npm run lint` + `npm run build`, puis vérification manuelle dans le navigateur (création simple, récurrence avec conflit, envoi de facture avec et sans e-mail patient).
