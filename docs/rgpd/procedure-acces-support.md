# Procédure d'accès du support aux données de production

> Brouillon : à valider par un juriste / DPO

Les données de production sont des données de santé. Cette procédure encadre tout accès d'une personne de l'équipe Pollorga à ces données (tableau de bord Convex, export, requête manuelle).

## Principes

1. **Aucun accès permanent.** Personne ne consulte les données de production en dehors d'une demande de support ouverte. Le nombre de membres du déploiement de production est réduit au strict nécessaire.
2. **Un ticket par accès.** Tout accès est rattaché à un ticket qui décrit la demande, le compte concerné et les données nécessaires.
3. **Consentement du praticien.** Avant l'accès, le praticien concerné donne son accord écrit (réponse au ticket), pour ce ticket uniquement.
4. **Minimisation.** Seules les données nécessaires à la demande sont consultées. Aucune donnée n'est copiée hors de la production (ni en local, ni en développement, ni dans une préversion, ni dans le ticket).
5. **Trace de chaque accès.** Chaque accès est consigné dans le registre ci-dessous (et, une fois la phase 29 en place, dans le journal des accès quand l'action passe par l'application).

## Déroulé

1. Le praticien ouvre une demande de support : [canal de support].
2. Le support évalue si un accès aux données est indispensable. Sinon, il répond sans accès.
3. Le support demande l'accord écrit du praticien, en précisant les données consultées et la durée.
4. Après accord, un membre du déploiement de production effectue l'accès, le plus court possible.
5. Il remplit une ligne du registre des accès.
6. Le ticket est clôturé ; aucune donnée patient n'y figure.

## Registre des accès

| Date | Ticket | Compte concerné (identifiant, pas de nom de patient) | Accord du praticien (date) | Personne | Données consultées | Motif |
|---|---|---|---|---|---|---|
| | | | | | | |

## Membres du déploiement de production Convex

Liste à tenir à jour à chaque arrivée ou départ, et à revoir [tous les trimestres].

| Nom | Rôle | Date d'ajout | Date de retrait | Justification |
|---|---|---|---|---|
| [à compléter] | | | | |

Les mêmes règles s'appliquent aux comptes ayant accès aux journaux de Vercel, au tableau de bord Clerk et au tableau de bord Resend.

## Export de la production (réversibilité)

`npx convex export` sur la production n'est autorisé que dans le cadre de la réversibilité (changement d'hébergeur, phase 33 de `docs/upgrade-plan.md`) ou d'une demande écrite d'un praticien portant sur son propre compte. L'export est chiffré, stocké [lieu], supprimé dès la fin de l'opération, et consigné dans le registre ci-dessus.

## Clé de chiffrement des notes

Section à compléter à l'étape 31.5 : lieu de sauvegarde de la clé hors de Convex, détenteurs, procédure de rotation.
