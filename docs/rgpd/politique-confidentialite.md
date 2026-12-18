# Politique de confidentialité

> Brouillon : à valider par un juriste / DPO

Ce texte s'adresse aux praticiens qui utilisent Pollorga. Il sera publié sur la page publique `/confidentialite` (étape 30.5 de `docs/upgrade-plan.md`). Les champs entre crochets sont à compléter.

## 1. Qui sommes-nous

Pollorga est une application de gestion de cabinet (patients, séances, agenda, facturation) éditée par [raison sociale], [adresse], [contact]. Délégué à la protection des données : [coordonnées, si désigné].

## 2. Rôles

- Pour les données de vos patients, **vous êtes responsable de traitement** et Pollorga agit comme **sous-traitant** : nous traitons ces données uniquement pour vous fournir le service, sur vos instructions.
- Pour les données de votre compte, Pollorga est responsable de traitement.

## 3. Données traitées

**Données de votre compte** : adresse e-mail et facteurs d'authentification (gérés par notre prestataire d'authentification), nom, profession, e-mail de contact, et, si vous les renseignez, SIRET, numéro ADELI ou RPPS et adresse professionnelle.

**Données de vos patients** : prénom, nom, adresse e-mail, date de naissance, statut de suivi, séances (date, heure, durée, type, statut de facturation et de paiement), notes de séance et numéros des factures émises.

Les factures PDF sont générées à la demande et ne sont pas conservées par Pollorga.

## 4. Finalités et bases légales

| Finalité | Base légale |
|---|---|
| Fournir le service (dossier patient, agenda, notes, facturation) | Exécution du contrat (art. 6.1.b RGPD) ; pour les données de santé, art. 9.2.h RGPD |
| Authentification et sécurité du service | Exécution du contrat et intérêt légitime (art. 6.1.f RGPD) |
| Envoi des factures à vos patients, à votre demande | Exécution du contrat |

À confirmer par le juriste / DPO.

## 5. Destinataires

Vos données ne sont ni vendues ni utilisées à des fins publicitaires. Elles sont accessibles :

- à vous seul pour les données de vos patients ; chaque compte est isolé des autres ;
- à nos sous-traitants techniques, dans la limite de leur prestation (liste dans `sous-traitants.md`) ;
- à notre support, uniquement à votre demande et selon une procédure tracée (`procedure-acces-support.md`).

## 6. Hébergement et transferts

[À compléter selon l'état de la phase 33.] À la date de ce brouillon, les prestataires techniques sont des sociétés établies aux États-Unis et ne sont pas connus comme certifiés HDS. L'application ne doit pas être utilisée avec des données réelles de patients tant que l'hébergement certifié HDS dans l'EEE n'est pas en place.

## 7. Durées de conservation

Voir `conservation.md`. En résumé : les données de vos patients sont conservées tant que vous ne les supprimez pas ; les données de votre compte sont supprimées avec votre compte, après qu'un export vous a été proposé ; le journal des accès est conservé un an.

## 8. Sécurité

Authentification obligatoire, isolation des données par compte, contrôle de l'identité dans chaque fonction serveur, absence de stockage des factures PDF. Mesures en cours de déploiement : double authentification obligatoire, journal des accès, chiffrement des notes de séance.

## 9. Vos droits

Vous disposez des droits d'accès, de rectification, d'effacement, de limitation, d'opposition et de portabilité sur les données de votre compte. Pour les exercer : [adresse de contact]. Vous pouvez introduire une réclamation auprès de la CNIL (www.cnil.fr).

Les demandes de vos patients concernant leurs données vous sont adressées, en tant que responsable de traitement. Pollorga vous fournit les moyens d'y répondre (export des données d'un patient, modification, suppression).

## 10. Mise à jour

Dernière mise à jour : [date].
