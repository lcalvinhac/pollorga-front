/**
 * Adresse d'expédition des e-mails de facturation (domaine vérifié chez Resend) et message
 * d'erreur du profil incomplet. L'identité du praticien (nom, profession, adresse de contact)
 * vient de son profil (`api.practitioners.get`), pas de ce fichier. Aucun secret, aucun import :
 * importable côté serveur (`app/api/`) comme côté client (page de facturation).
 */
export const BILLING_EMAIL = "facturation@pollorga.org";

/**
 * Corps (`error`) de la réponse 409 de `/api/generate-invoice` et `/api/send` quand le profil
 * praticien manque ou est incomplet ; la page de facturation le compare pour afficher son toast.
 */
export const PROFILE_INCOMPLETE = "Profil praticien incomplet";

/**
 * Expéditeur au format « "Nom" <adresse> » attendu par Resend : le nom du praticien est le nom
 * affiché, l'adresse reste celle du domaine vérifié. Les caractères qui casseraient l'en-tête
 * (retours à la ligne, chevrons, guillemets, barres obliques inverses) sont remplacés par une
 * espace. Si le nom est vide après nettoyage, seule l'adresse est renvoyée.
 */
export function billingSender(practitionerName: string): string {
  const displayName = practitionerName.replace(/[\r\n<>"\\]/g, " ").replace(/\s+/g, " ").trim();
  return displayName ? `"${displayName}" <${BILLING_EMAIL}>` : BILLING_EMAIL;
}
