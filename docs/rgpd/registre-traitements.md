# Registre des activités de traitement

> Brouillon : à valider par un juriste / DPO

Registre au sens de l'article 30 du RGPD. Une fiche par traitement. Les champs entre crochets sont à compléter.

## Fiche 1 : dossier patient, agenda, facturation

| Rubrique | Contenu |
|---|---|
| Responsable de traitement | Le praticien utilisateur de Pollorga : [nom, adresse, numéro ADELI ou RPPS] |
| Sous-traitant | Éditeur de Pollorga : [raison sociale, adresse, contact] |
| Délégué à la protection des données | [à désigner si requis, coordonnées] |
| Date de création de la fiche | [date] |
| Date de dernière mise à jour | [date] |

### Finalités

- Tenue du dossier des patients suivis par le praticien.
- Gestion de l'agenda des séances (prise de rendez-vous, déplacement, récurrence).
- Rédaction de notes de séance.
- Facturation des séances : génération d'une facture PDF à la demande et envoi par e-mail au patient.
- Rappels de séance par e-mail (étape F4.1), environ 24 h avant, si le praticien les a activés et que le patient n'en est pas désinscrit.

### Base légale

- Article 6.1.b du RGPD (exécution du contrat de soins entre le praticien et le patient) et 6.1.c (obligations comptables pour la facturation). À confirmer.
- Données de santé : article 9.2.h du RGPD (traitement nécessaire aux fins de la médecine préventive, des diagnostics médicaux, de la prise en charge sanitaire, sous la responsabilité d'un professionnel soumis au secret professionnel).

### Catégories de personnes concernées

- Patients du praticien.
- Praticien utilisateur (données de compte et d'identité professionnelle).

### Catégories de données

Données stockées dans la base Convex (`convex/schema.ts`) :

| Table | Données | Nature |
|---|---|---|
| `patients` | Prénom, nom, adresse e-mail, date de naissance, statut de suivi, mode de paiement (paiement direct ou non) | Identification ; données de santé par le contexte (personne suivie par un professionnel de santé) |
| `seances` | Date, heure, durée, type de séance (Bilan, Bilan d'évolution, Suivi), statut facturé / payé, découpage éventuel | Données de santé (parcours de soins) |
| `notes` | Texte libre rédigé par le praticien pour une séance | Données de santé, potentiellement sensibles |
| `invoices` | Numéro de facture, mois, année, identifiant du patient, date d'émission | Données de facturation |
| `practitioners` | Nom, profession, e-mail de contact, SIRET, numéro ADELI ou RPPS, adresse | Identité professionnelle du praticien |

Données traitées hors de la base :

- **Clerk** : adresse e-mail et facteurs d'authentification du praticien.
- **Facture PDF** : générée à la demande, non stockée par Pollorga ; contient le nom du patient, les dates, types et durées des séances du mois et les montants, ainsi que l'identité du praticien.
- **E-mail de facture** (Resend) : adresse e-mail du patient, message libre du praticien, facture PDF en pièce jointe.
- **Rappel de séance** (Resend, envoyé depuis Convex) : adresse e-mail du patient ou de son responsable légal, date et heure de la séance, nom, adresse et e-mail de contact du praticien. Pas de type de séance ni de nom de patient.

### Destinataires

- Le praticien (seul utilisateur ayant accès aux données de ses patients ; isolation par compte, `convex/lib/auth.ts`).
- Le patient, destinataire de ses factures par e-mail.
- Les sous-traitants techniques listés dans `sous-traitants.md`, dans la limite de leur prestation.
- Le support de Pollorga, uniquement selon `procedure-acces-support.md`.

### Transferts hors de l'Union européenne

Oui à ce jour : les sous-traitants actuels sont des sociétés américaines (voir `sous-traitants.md`). Garanties à documenter pour chacun. Cible : hébergement HDS dans l'EEE (phase 33 de `docs/upgrade-plan.md`).

### Durées de conservation

Voir `conservation.md`.

### Mesures de sécurité

En place :

- Authentification par Clerk ; chaque fonction serveur vérifie l'identité et filtre les données par compte (`requireUserId`, `getOwned`).
- Les routes `app/api/` vérifient l'authentification, valident leurs entrées et ne journalisent que le type des erreurs, jamais de contenu patient.
- Les factures PDF ne sont pas stockées.
- La suppression d'un patient supprime ses séances et ses notes (`convex/lib/triggers.ts`).
- Les environnements de développement n'utilisent que des données fictives.

Prévues (`docs/upgrade-plan.md`, phases 28 à 33) :

- Double authentification obligatoire et expiration de session après inactivité (28.2).
- En-têtes de sécurité HTTP (28.4).
- Journal des accès (phase 29).
- Export des données d'un patient et du compte, suppression du compte (phase 30).
- Chiffrement des notes de séance (phase 31).
- Purge du journal des accès (phase 32).
- Hébergement certifié HDS dans l'EEE (phase 33).

## Fiche 2 : gestion des comptes praticiens

| Rubrique | Contenu |
|---|---|
| Responsable de traitement | Éditeur de Pollorga : [raison sociale, adresse, contact] |
| Finalité | Création et gestion du compte, authentification, envoi des factures au nom du praticien |
| Base légale | Article 6.1.b du RGPD (exécution des conditions d'utilisation). À confirmer. |
| Personnes concernées | Praticiens utilisateurs |
| Données | E-mail de connexion, facteurs d'authentification (Clerk) ; nom, profession, e-mail de contact, SIRET, ADELI ou RPPS, adresse (`practitioners`) |
| Destinataires | Éditeur de Pollorga ; Clerk, Convex, Vercel, Resend (voir `sous-traitants.md`) ; les patients du praticien voient son identité sur les factures |
| Transferts hors UE | Oui à ce jour (voir `sous-traitants.md`) |
| Conservation | Durée du compte ; suppression à la suppression du compte, après proposition d'un export (voir `conservation.md`) |
