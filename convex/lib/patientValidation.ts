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
export type PatientFieldErrors = Partial<Record<
    | "firstName" | "lastName" | "email" | "DoB"
    | "phone" | "address" | "referrer" | "reason"
    | "guardianName" | "guardianRelation" | "guardianEmail" | "guardianPhone",
    string
>>;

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

/**
 * Format souple d'un numéro français : 0 ou +33 / 0033 (avec « (0) » toléré), puis 9 chiffres,
 * groupés par deux ou non, séparés par des espaces, des points ou des tirets.
 */
export const PHONE_PATTERN = /^(?:(?:\+|00)33[\s.-]?(?:\(0\)[\s.-]?)?|0)[1-9](?:[\s.-]?\d{2}){4}$/;
export const PHONE_INVALID = "Numéro de téléphone invalide.";
export const GUARDIAN_NAME_REQUIRED = "Veuillez renseigner le nom du responsable légal.";
export const GUARDIAN_RELATION_REQUIRED = "Veuillez préciser le lien avec le patient.";

/** Responsable légal tel que saisi : chaînes, éventuellement vides. */
export type GuardianInput = { name: string; relation: string; email: string; phone: string };

/**
 * Champs facultatifs du dossier (étape F1.3), tels que saisis. `referrer` et `reason` sont des
 * données de santé : ne jamais les logger ni les envoyer par e-mail.
 */
export type PatientRecordInput = {
    phone: string;
    address: string;
    referrer: string;
    reason: string;
    guardian: GuardianInput;
};

/** Le responsable légal est-il renseigné (au moins un champ non vide) ? */
export const hasGuardianInput = (guardian: GuardianInput) =>
    Object.values(guardian).some((value) => value.trim() !== "");

const tooLongMessage = (label: string) => `${label} ne doit pas dépasser ${PATIENT_TEXT_MAX_LENGTH} caractères.`;

/**
 * Erreurs des champs facultatifs du dossier ; un objet vide s'ils sont valides. Un champ vide est
 * valide. Le responsable légal, s'il est renseigné, doit avoir un nom et un lien avec le patient.
 */
export function validatePatientRecordFields(fields: PatientRecordInput): PatientFieldErrors {
    const errors: PatientFieldErrors = {};
    const phone = fields.phone.trim();
    if (tooLong(fields.phone)) errors.phone = tooLongMessage("Le téléphone");
    else if (phone && !PHONE_PATTERN.test(phone)) errors.phone = PHONE_INVALID;
    if (tooLong(fields.address)) errors.address = tooLongMessage("L'adresse");
    if (tooLong(fields.referrer)) errors.referrer = tooLongMessage("Le médecin prescripteur");
    if (tooLong(fields.reason)) errors.reason = tooLongMessage("Le motif de consultation");

    const guardian = fields.guardian;
    if (hasGuardianInput(guardian)) {
        if (!guardian.name.trim()) errors.guardianName = GUARDIAN_NAME_REQUIRED;
        else if (tooLong(guardian.name)) errors.guardianName = tooLongMessage("Le nom");
        if (!guardian.relation.trim()) errors.guardianRelation = GUARDIAN_RELATION_REQUIRED;
        else if (tooLong(guardian.relation)) errors.guardianRelation = tooLongMessage("Le lien");
        const email = guardian.email.trim();
        if (tooLong(guardian.email)) errors.guardianEmail = tooLongMessage("L'email");
        else if (email && !EMAIL_PATTERN.test(email)) errors.guardianEmail = EMAIL_INVALID;
        const guardianPhone = guardian.phone.trim();
        if (tooLong(guardian.phone)) errors.guardianPhone = tooLongMessage("Le téléphone");
        else if (guardianPhone && !PHONE_PATTERN.test(guardianPhone)) errors.guardianPhone = PHONE_INVALID;
    }
    return errors;
}

/** Valeur sans espaces superflus, ou `undefined` si elle est vide (le champ est alors retiré). */
const optional = (value: string) => value.trim() || undefined;

/**
 * Champs du dossier prêts à écrire : un champ vide vaut `undefined`, ce qui le retire du document
 * au `patch` ; un responsable légal entièrement vide est retiré aussi.
 */
export function normalizePatientRecordFields(fields: PatientRecordInput) {
    const { guardian } = fields;
    return {
        phone: optional(fields.phone),
        address: optional(fields.address),
        referrer: optional(fields.referrer),
        reason: optional(fields.reason),
        guardian: hasGuardianInput(guardian)
            ? {
                name: guardian.name.trim(),
                relation: guardian.relation.trim(),
                email: optional(guardian.email),
                phone: optional(guardian.phone),
            }
            : undefined,
    };
}
