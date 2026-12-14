/**
 * Adresse d'expédition des e-mails de facturation (domaine vérifié chez Resend).
 * L'identité du praticien (nom, profession, adresse de contact) vient de son profil
 * (`api.practitioners.get`), pas de ce fichier. Utilisé uniquement côté serveur (`app/api/`).
 */
export const BILLING_EMAIL = "facturation@pollorga.org";

/**
 * Expéditeur au format « "Nom" <adresse> » attendu par Resend : le nom du praticien est le nom
 * affiché, l'adresse reste celle du domaine vérifié. Les caractères qui casseraient l'en-tête
 * (retours à la ligne, chevrons, guillemets, barres obliques inverses) sont retirés.
 */
export function billingSender(practitionerName: string): string {
  const displayName = practitionerName.replace(/[\r\n<>"\\]/g, " ").replace(/\s+/g, " ").trim();
  return displayName ? `"${displayName}" <${BILLING_EMAIL}>` : BILLING_EMAIL;
}
