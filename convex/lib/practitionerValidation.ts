import { EMAIL_INVALID, EMAIL_PATTERN } from "./patientValidation";

/**
 * Validation du profil praticien, partagée par convex/practitioners.ts (refus à l'écriture),
 * app/api/_lib/practitioner-profile.ts (409 si incomplet) et la page des paramètres.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const PRACTITIONER_NAME_REQUIRED = "Veuillez renseigner votre nom.";
export const PRACTITIONER_PROFESSION_REQUIRED = "Veuillez renseigner votre profession.";

export type PractitionerFields = { name: string; profession: string; contactEmail: string };
export type PractitionerFieldErrors = Partial<Record<keyof PractitionerFields, string>>;

/** Erreurs de chaque champ ; un objet vide si le profil est valide. */
export function validatePractitionerFields(fields: PractitionerFields): PractitionerFieldErrors {
    const errors: PractitionerFieldErrors = {};
    if (!fields.name.trim()) errors.name = PRACTITIONER_NAME_REQUIRED;
    if (!fields.profession.trim()) errors.profession = PRACTITIONER_PROFESSION_REQUIRED;
    if (!EMAIL_PATTERN.test(fields.contactEmail.trim())) errors.contactEmail = EMAIL_INVALID;
    return errors;
}
