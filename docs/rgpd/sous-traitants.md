# Sous-traitants

> Brouillon : à valider par un juriste / DPO

Liste des sous-traitants ultérieurs qui traitent des données pour Pollorga. Les informations marquées « à vérifier » doivent être confirmées auprès de chaque prestataire (contrat, DPA, documentation de conformité) avant toute mise en production avec des données réelles. Le statut HDS se vérifie sur la liste officielle des hébergeurs certifiés publiée par l'Agence du numérique en santé (esante.gouv.fr).

Écart correspondant : G1 (`docs/upgrade-plan.md`, section 2.16). Aucun des prestataires ci-dessous n'est connu à ce jour comme certifié HDS ; tous sont des sociétés américaines, donc soumises à des lois à portée extraterritoriale.

## Synthèse

| Prestataire | Rôle | Données touchées | Localisation | Garanties de transfert | Statut HDS |
|---|---|---|---|---|---|
| Convex | Base de données et fonctions serveur | Toutes les données de l'application : patients, séances, notes, factures (numéros), profil praticien | [région du déploiement de production : à vérifier] | [DPA, clauses contractuelles types, Data Privacy Framework : à vérifier] | Non connu comme certifié (à vérifier) |
| Vercel | Hébergement de l'application Next.js et des routes `app/api/` | Transit de toutes les requêtes ; génération du PDF de facture en mémoire (nom du patient, séances, montants) ; journaux techniques | [région des fonctions : à vérifier] | [à vérifier] | Non connu comme certifié (à vérifier) |
| Clerk | Authentification des praticiens | E-mail de connexion, facteurs d'authentification, métadonnées de session du praticien. Aucune donnée patient. | [à vérifier] | [à vérifier] | Non connu comme certifié (à vérifier) |
| Resend | Envoi des factures, des relances d'impayé et des rappels de séance par e-mail | Adresse e-mail du patient (ou de son responsable légal), nom et profession du praticien, message libre, facture PDF en pièce jointe ; pour les rappels : date et heure de la séance, nom, adresse et e-mail de contact du praticien | [à vérifier] | [à vérifier] | Non connu comme certifié (à vérifier) |

## Détail par prestataire

### Convex

- **Usage dans le code** : `convex/` (schéma, queries, mutations), `providers/convex-client-provider.tsx`.
- **Données** : l'ensemble des tables de `convex/schema.ts`. Les notes de séance sont aujourd'hui stockées en clair (écart G5, corrigé en phase 31).
- **Accès** : les membres du déploiement de production peuvent lire les données depuis le tableau de bord Convex. Leur liste est tenue dans `procedure-acces-support.md`.
- **Sauvegardes** : [politique de sauvegarde et localisation : à vérifier].
- **Contrat** : [DPA signé : oui / non, date].

### Vercel

- **Usage dans le code** : hébergement de l'application ; `app/api/generate-pdf` utilise `@sparticuz/chromium` dans une fonction Vercel.
- **Données** : aucune donnée stockée par Pollorga chez Vercel. Les requêtes et le HTML de facture transitent par les fonctions ; le PDF n'est pas conservé. Les journaux de fonctions ne contiennent que le type des erreurs (règle 4 de `CLAUDE.md`).
- **Contrat** : [DPA signé : oui / non, date].

### Clerk

- **Usage dans le code** : `@clerk/nextjs`, `middleware.ts`, `convex/auth.config.js`.
- **Données** : identité de connexion du praticien uniquement.
- **Contrat** : [DPA signé : oui / non, date].
- **Remarque** : à terme, envisager Pro Santé Connect (e-CPS) pour l'authentification des professionnels de santé (phase 33.5).

### Resend

- **Usage dans le code** : `app/api/send/route.ts` (factures, relances), appelé depuis Vercel ; `convex/reminders.ts` (rappels de séance, étape F4.1), appelé depuis Convex par l'API HTTP de Resend avec la variable d'environnement Convex `RESEND_API_KEY`.
- **Données** : chaque e-mail de facture contient l'adresse du patient et la facture du mois. Un rappel de séance, envoyé environ 24 h avant si le praticien l'a activé et que le patient n'est pas désinscrit, contient seulement l'adresse du destinataire, la date et l'heure de la séance, et le nom, l'adresse et l'e-mail de contact du praticien : ni le type de séance, ni le nom du patient, ni aucune note. Le contenu des rappels transite donc aussi de Convex vers Resend. [Durée de conservation des e-mails et des pièces jointes chez Resend : à vérifier.]
- **Contrat** : [DPA signé : oui / non, date].
- **Cible** : remplacer par un prestataire hébergé dans l'UE (phase 33.4).

## Cible

Phase 33 de `docs/upgrade-plan.md` : hébergeur certifié HDS dans l'EEE pour l'application et la base (Convex auto-hébergé), prestataire d'e-mail hébergé dans l'UE, DPA signé avec chaque sous-traitant. Ce document est à mettre à jour à chaque changement de prestataire.
