# Durées de conservation

> Brouillon : à valider par un juriste / DPO

Durées proposées, par catégorie de données. Elles s'appuient sur le référentiel de la CNIL relatif aux traitements de données personnelles destinés à la gestion des cabinets médicaux et paramédicaux. La profession exacte des praticiens utilisateurs et la durée applicable sont à confirmer.

| Données | Durée | Point de départ | Qui conserve | Mise en œuvre |
|---|---|---|---|---|
| Dossier patient : patient, séances, notes | 20 ans | Dernière séance du patient | Le praticien, dans Pollorga ou par export | Pas de purge automatique : le praticien est responsable de traitement et supprime lui-même le patient (étape 32.2). La suppression d'un patient supprime ses séances et ses notes. |
| Factures | 10 ans | Émission de la facture | Le praticien | Pollorga ne stocke pas les PDF de facture (seulement les numéros, table `invoices`) : le praticien conserve les factures qu'il génère. |
| Journal des accès | 1 an | Date de l'entrée | Pollorga | Purge quotidienne automatique (étape 32.1, après la création du journal en phase 29). |
| Données du compte praticien | Durée du compte | Suppression du compte | Pollorga | À la suppression du compte, toutes les données du compte sont supprimées (étape 30.3), après qu'un export a été proposé (étape 30.2). |
| E-mails de facture chez Resend | [à vérifier auprès de Resend] | Envoi | Resend | Voir `sous-traitants.md`. |
| Sauvegardes de la base | [à vérifier auprès de l'hébergeur] | Date de la sauvegarde | Hébergeur | Voir `sous-traitants.md`. |

## Points d'attention

- **Suppression du compte et dossiers patients.** Supprimer le compte supprime les dossiers patients avant la fin de la durée de 20 ans. Le dialogue de suppression doit proposer l'export d'abord et rappeler que le praticien reste tenu de conserver les dossiers et les factures (étape 30.3).
- **Suppression d'un patient.** Elle est définitive ; le dialogue rappelle la durée de conservation (étape 32.2).
- **État actuel.** À la date de ce brouillon, ni la suppression du compte, ni le journal des accès, ni sa purge n'existent dans le code (écarts G3 et G7).
