/**
 * Validation des champs saisis pour un patient, partagée par convex/patients.ts (refus côté
 * serveur) et les formulaires (message sous le champ). Ce module n'exporte aucune
 * query/mutation : il n'est pas appelable depuis le client.
 */
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LAST_NAME_REQUIRED = "Veuillez renseigner le nom.";
export const EMAIL_INVALID = "Adresse e-mail invalide.";

/** Longueur maximale du prénom, du nom et de l'email (aussi le `maxLength` des champs). */
export const PATIENT_TEXT_MAX_LENGTH = 120;
const tooLong = (value: string) => value.length > PATIENT_TEXT_MAX_LENGTH;

// `DoB` n'est rempli que par les formulaires : le serveur le vérifie à part (`assertValidDoB`).
// Le serveur ne vérifie que la longueur de `firstName` ; le formulaire exige aussi qu'il soit rempli.
export type PatientFieldErrors = Partial<Record<"firstName" | "lastName" | "email" | "DoB", string>>;

/** Erreurs du prénom, du nom et de l'email ; un objet vide s'ils sont valides. */
export function validatePatientFields(
    fields: { firstName: string; lastName: string; email: string },
): PatientFieldErrors {
    const errors: PatientFieldErrors = {};
    if (tooLong(fields.firstName)) {
        errors.firstName = `Le prénom ne doit pas dépasser ${PATIENT_TEXT_MAX_LENGTH} caractères.`;
    }
    if (!fields.lastName.trim()) errors.lastName = LAST_NAME_REQUIRED;
    else if (tooLong(fields.lastName)) {
        errors.lastName = `Le nom ne doit pas dépasser ${PATIENT_TEXT_MAX_LENGTH} caractères.`;
    }
    if (tooLong(fields.email)) {
        errors.email = `L'email ne doit pas dépasser ${PATIENT_TEXT_MAX_LENGTH} caractères.`;
    } else if (!EMAIL_PATTERN.test(fields.email)) errors.email = EMAIL_INVALID;
    return errors;
}
