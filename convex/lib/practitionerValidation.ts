import { EMAIL_INVALID, EMAIL_PATTERN } from "./patientValidation";

/**
 * Validation du profil praticien, partagée par convex/practitioners.ts (refus à l'écriture),
 * app/api/_lib/practitioner-profile.ts (409 si incomplet) et la page des paramètres.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
export const PRACTITIONER_NAME_REQUIRED = "Veuillez renseigner votre nom.";
export const PRACTITIONER_PROFESSION_REQUIRED = "Veuillez renseigner votre profession.";
export const SIRET_INVALID = "Le numéro SIRET doit comporter 14 chiffres.";
export const ADELI_OR_RPPS_INVALID = "Le numéro ADELI comporte 9 chiffres, le numéro RPPS 11 chiffres.";

/**
 * `siret`, `adeliOrRpps` et `address` sont facultatifs (étape 16.1) : absents ou vides, ils
 * sont valides ; renseignés, ils doivent respecter leur format une fois les espaces retirés.
 */
export type PractitionerFields = {
    name: string;
    profession: string;
    contactEmail: string;
    siret?: string;
    adeliOrRpps?: string;
    address?: string;
};
export type PractitionerFieldErrors = Partial<Record<keyof PractitionerFields, string>>;

/** Retire les espaces d'un identifiant (saisi souvent par groupes de chiffres). */
const compact = (value: string) => value.replace(/\s+/g, "");

/** Erreurs de chaque champ ; un objet vide si le profil est valide. */
export function validatePractitionerFields(fields: PractitionerFields): PractitionerFieldErrors {
    const errors: PractitionerFieldErrors = {};
    if (!fields.name.trim()) errors.name = PRACTITIONER_NAME_REQUIRED;
    if (!fields.profession.trim()) errors.profession = PRACTITIONER_PROFESSION_REQUIRED;
    if (!EMAIL_PATTERN.test(fields.contactEmail.trim())) errors.contactEmail = EMAIL_INVALID;

    const siret = compact(fields.siret ?? "");
    if (siret && !/^\d{14}$/.test(siret)) errors.siret = SIRET_INVALID;

    // ADELI (9 chiffres) ou RPPS (11 chiffres) : un seul champ, l'un ou l'autre.
    const adeliOrRpps = compact(fields.adeliOrRpps ?? "");
    if (adeliOrRpps && !/^(\d{9}|\d{11})$/.test(adeliOrRpps)) errors.adeliOrRpps = ADELI_OR_RPPS_INVALID;

    return errors;
}
