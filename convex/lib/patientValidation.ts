/**
 * Validation des champs saisis pour un patient, partagée par convex/patients.ts (refus côté
 * serveur) et les formulaires (message sous le champ). Ce module n'exporte aucune
 * query/mutation : il n'est pas appelable depuis le client.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LAST_NAME_REQUIRED = "Veuillez renseigner le nom.";
export const EMAIL_INVALID = "Adresse email invalide.";

// `firstName` et `DoB` ne sont remplis que par les formulaires : le serveur vérifie `DoB` à part
// (`assertValidDoB`) et ne vérifie pas `firstName`.
export type PatientFieldErrors = Partial<Record<"firstName" | "lastName" | "email" | "DoB", string>>;

/** Erreurs du nom et de l'email ; un objet vide si les deux sont valides. */
export function validatePatientFields(fields: { lastName: string; email: string }): PatientFieldErrors {
    const errors: PatientFieldErrors = {};
    if (!fields.lastName.trim()) errors.lastName = LAST_NAME_REQUIRED;
    if (!EMAIL_PATTERN.test(fields.email)) errors.email = EMAIL_INVALID;
    return errors;
}
