/**
 * Identité du praticien affichée sur les factures et dans les e-mails.
 * Utilisée uniquement côté serveur (`app/api/`), mais ne contient aucun secret.
 */
export const PRACTITIONER = {
  name: "Louis Pollart",
  profession: "Psychomotricien",
  billingEmail: "facturation@pollorga.org",
} as const;

/** Expéditeur des e-mails de facturation (format « Nom <adresse> » attendu par Resend). */
export const BILLING_SENDER = `${PRACTITIONER.name} <${PRACTITIONER.billingEmail}>`;
