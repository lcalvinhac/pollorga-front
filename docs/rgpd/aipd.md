# Analyse d'impact relative à la protection des données (AIPD)

> Brouillon : à valider par un juriste / DPO

Squelette à compléter. Le traitement de données de santé à grande échelle ou par un nouvel outil relève des critères de la CNIL qui rendent l'AIPD nécessaire ; la nécessité et le périmètre sont à confirmer. Le logiciel PIA de la CNIL peut servir de support.

## 1. Description du traitement

- **Traitement** : dossier patient, agenda, facturation (voir fiche 1 de `registre-traitements.md`).
- **Responsable de traitement** : le praticien. **Sous-traitant** : l'éditeur de Pollorga.
- **Données** : voir `registre-traitements.md`, catégories de données.
- **Cycle de vie** : saisie par le praticien, stockage dans Convex, consultation dans l'application, génération de factures PDF à la demande, envoi par e-mail, suppression par le praticien ou à la suppression du compte.
- **Supports et prestataires** : voir `sous-traitants.md`.

## 2. Nécessité et proportionnalité

| Point | Constat | À compléter |
|---|---|---|
| Finalités déterminées, explicites et légitimes | Gestion du suivi et de la facturation | |
| Base légale | Art. 9.2.h RGPD | |
| Minimisation | La date de naissance est obligatoire mais seulement affichée (écart G6, étape 30.4) | |
| Exactitude | Modification des données par le praticien | |
| Durées de conservation | Voir `conservation.md` | |
| Information des personnes | `notice-patient.md`, `politique-confidentialite.md` | |
| Droits d'accès et de portabilité | Pas d'export à ce jour (écart G4, étapes 30.1 et 30.2) | |
| Droit à l'effacement | Suppression d'un patient possible ; pas de suppression de compte (écart G7, étape 30.3) | |
| Sous-traitants | Hors UE, non connus comme HDS (écart G1, phase 33) | |

## 3. Risques

Pour chaque risque : sources, menaces, impacts sur les personnes, mesures existantes et prévues, gravité, vraisemblance.

### 3.1 Accès illégitime aux données

- **Sources** : compte praticien compromis, membre d'un prestataire, membre du déploiement de production, autre utilisateur de l'application.
- **Mesures existantes** : authentification, isolation par compte dans chaque fonction serveur.
- **Mesures prévues** : double authentification et expiration de session (28.2), en-têtes de sécurité (28.4), journal des accès (29), chiffrement des notes (31), procédure d'accès du support (`procedure-acces-support.md`), hébergement HDS (33).
- **Gravité** : [à évaluer]. **Vraisemblance** : [à évaluer].

### 3.2 Modification non désirée des données

- **Sources** : erreur de manipulation, compte compromis.
- **Mesures existantes** : contrôle de propriété sur chaque mutation.
- **Mesures prévues** : journal des accès (29).
- **Gravité** : [à évaluer]. **Vraisemblance** : [à évaluer].

### 3.3 Disparition des données

- **Sources** : suppression accidentelle, défaillance du prestataire, suppression du compte.
- **Mesures existantes** : [sauvegardes du prestataire : à vérifier].
- **Mesures prévues** : export du patient et du compte (30.1, 30.2), confirmation avant suppression du compte (30.3).
- **Gravité** : [à évaluer]. **Vraisemblance** : [à évaluer].

## 4. Plan d'action

| Mesure | Étape du plan | Responsable | Échéance | État |
|---|---|---|---|---|
| Documents de conformité | 28.1 | | | Brouillon |
| Double authentification, expiration de session | 28.2 | | | |
| Émetteur Clerk par variable d'environnement | 28.3 | | | |
| En-têtes de sécurité HTTP | 28.4 | | | |
| Règle sur les données de production dans `CLAUDE.md` | 28.5 | | | |
| Journal des accès | 29 | | | |
| Export, suppression du compte, date de naissance facultative, page de confidentialité | 30 | | | |
| Chiffrement des notes | 31 | | | |
| Purge du journal | 32 | | | |
| Hébergement HDS dans l'EEE | 33 | | | |

## 5. Validation

- Avis du DPO : [à compléter]
- Avis des personnes concernées ou de leurs représentants : [à compléter, si recueilli]
- Décision du responsable de traitement : [à compléter, date]
