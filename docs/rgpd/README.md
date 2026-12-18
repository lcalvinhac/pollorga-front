# Conformité RGPD et CNIL

> Brouillon : à valider par un juriste / DPO

Ce dossier rassemble les documents de conformité de Pollorga pour le traitement des données de santé des patients (issue #80, étape 28.1 de `docs/upgrade-plan.md`). Il s'agit de modèles rédigés à partir du code : ils ne constituent pas un avis juridique et doivent être relus, complétés et validés avant tout usage avec des données réelles.

L'analyse des écarts (G1 à G11) se trouve à la section 2.16 de `docs/upgrade-plan.md`.

## Documents

| Document | Contenu |
|---|---|
| [registre-traitements.md](registre-traitements.md) | Registre des activités de traitement : « dossier patient, agenda, facturation » |
| [sous-traitants.md](sous-traitants.md) | Liste des sous-traitants (Convex, Vercel, Clerk, Resend) : localisation, données, garanties, statut HDS |
| [conservation.md](conservation.md) | Durées de conservation par catégorie de données |
| [politique-confidentialite.md](politique-confidentialite.md) | Politique de confidentialité de l'application (praticiens utilisateurs) |
| [notice-patient.md](notice-patient.md) | Modèle de notice d'information que le praticien remet à ses patients |
| [procedure-acces-support.md](procedure-acces-support.md) | Procédure d'accès du support aux données de production |
| [aipd.md](aipd.md) | Squelette de l'analyse d'impact relative à la protection des données (AIPD) |

## Rôles

- **Le praticien** est responsable de traitement pour les données de ses patients (dossier, séances, notes, facturation).
- **L'éditeur de Pollorga** est sous-traitant du praticien pour ces données, et responsable de traitement pour les données de compte des praticiens (identité, connexion).
- Les prestataires techniques listés dans `sous-traitants.md` sont sous-traitants ultérieurs.

Cette répartition est à confirmer par le juriste / DPO.

## Avertissement

Tant que la phase 33 de `docs/upgrade-plan.md` (hébergement certifié HDS dans l'EEE) n'est pas terminée, **aucune donnée réelle de patient** ne doit être saisie dans l'application.
