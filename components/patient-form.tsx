import { usePatientModal, type PatientInfo } from "@/store/use-patient-modal";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import React, { useCallback, useEffect, useId, useState } from "react";
import DateSelect from "./date-select";
import { Checkbox } from "@/components/ui/checkbox";
import { calculateAge, cn, formatDate } from "@/lib/utils";
import {
    hasGuardianInput,
    PATIENT_TEXT_MAX_LENGTH,
    validatePatientFields,
    validatePatientRecordFields,
    type GuardianInput,
    type PatientFieldErrors,
} from "@/convex/lib/patientValidation";
import { FieldError } from "./field-error";
import { ChevronDown } from "lucide-react";

const TEXT_FIELDS = [
    "firstName", "lastName", "email", "phone", "address", "referrer", "reason",
] as const satisfies readonly (keyof PatientInfo)[];
type TextField = (typeof TEXT_FIELDS)[number];

const isTextField = (name: string): name is TextField =>
    (TEXT_FIELDS as readonly string[]).includes(name);

/**
 * Erreurs du formulaire, champ par champ ; un objet vide s'il est valide. La validation native
 * du navigateur est désactivée (`noValidate`) pour afficher les messages sous les champs.
 */
export function validatePatientForm(info: PatientInfo): PatientFieldErrors {
    const errors = { ...validatePatientFields(info), ...validatePatientRecordFields(info) };
    if (!info.firstName.trim()) errors.firstName = "Veuillez renseigner le prénom.";
    if (!info.DoB) errors.DoB = "Veuillez renseigner la date de naissance.";
    return errors;
}

// Plage d'années pour la date de naissance : de 120 ans à l'année en cours.
const DOB_MAX_AGE = 120;

// En dessous de cet âge, la section « Responsable légal » s'ouvre d'elle-même.
const MAJORITY_AGE = 18;

const isMinor = (DoB: string) => {
    const age = calculateAge(DoB);
    return age !== null && age < MAJORITY_AGE;
};

const GUARDIAN_ERROR_FIELDS: Record<keyof GuardianInput, keyof PatientFieldErrors> = {
    name: "guardianName",
    relation: "guardianRelation",
    email: "guardianEmail",
    phone: "guardianPhone",
};

const GUARDIAN_FIELDS: {
    key: keyof GuardianInput;
    label: string;
    type: "text" | "email" | "tel";
    placeholder: string;
    span: boolean;
}[] = [
    { key: "name", label: "Nom et prénom", type: "text", placeholder: "Ex. : Marie Dupont", span: false },
    { key: "relation", label: "Lien avec le patient", type: "text", placeholder: "Ex. : Mère, père, tuteur…", span: false },
    { key: "email", label: "E-mail (facultatif)", type: "email", placeholder: "Ex. : marie.dupont@exemple.fr", span: true },
    { key: "phone", label: "Téléphone (facultatif)", type: "tel", placeholder: "Ex. : 06 12 34 56 78", span: true },
];

const OPTIONAL_FIELDS: {
    name: "phone" | "address" | "referrer" | "reason";
    label: string;
    type: "text" | "tel";
    placeholder: string;
    autoComplete?: string;
}[] = [
    { name: "phone", label: "Téléphone (facultatif)", type: "tel", placeholder: "Ex. : 06 12 34 56 78", autoComplete: "off" },
    { name: "address", label: "Adresse (facultatif)", type: "text", placeholder: "Ex. : 12 rue de la Paix, 75002 Paris", autoComplete: "off" },
    { name: "referrer", label: "Médecin prescripteur (facultatif)", type: "text", placeholder: "Ex. : Dr Martin" },
    { name: "reason", label: "Motif de consultation (facultatif)", type: "text", placeholder: "Ex. : Bilan demandé par l'école" },
];

interface PatientFormProps {
    disabled: boolean;
    /** Messages affichés sous les champs concernés. */
    errors?: PatientFieldErrors;
    /** Appelé quand un champ validé est modifié (pour effacer son message). */
    onFieldChange?: (field: keyof PatientFieldErrors) => void;
}
const PatientForm = ({
    disabled,
    errors = {},
    onFieldChange,
}: PatientFormProps) => {

    const { patientInfo, setPatientInfo } = usePatientModal();
    const currentYear = new Date().getFullYear();
    const dobMinYear = currentYear - DOB_MAX_AGE;
    const dobLabelId = useId();
    const directPaymentHintId = useId();
    const guardianSectionId = useId();

    // « Responsable légal » : replié par défaut, ouvert s'il est déjà renseigné, si le patient est
    // mineur (aussi quand la date de naissance change) ou si l'un de ses champs est en erreur.
    const [guardianOpen, setGuardianOpen] = useState(
        () => hasGuardianInput(patientInfo.guardian) || isMinor(patientInfo.DoB),
    );
    useEffect(() => {
        if (isMinor(patientInfo.DoB)) setGuardianOpen(true);
    }, [patientInfo.DoB]);
    const hasGuardianError = Object.values(GUARDIAN_ERROR_FIELDS).some((field) => errors[field]);
    useEffect(() => {
        if (hasGuardianError) setGuardianOpen(true);
    }, [hasGuardianError]);


    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        if (isTextField(name)) {
            setPatientInfo(name, value);
            onFieldChange?.(name);
        }
    }, [setPatientInfo, onFieldChange]);

    // `null` : la date a été effacée (jour invalide pour le nouveau mois), le formulaire la redemande.
    const handleDateOfBirthChange = useCallback((date: Date | null) => {
        setPatientInfo('DoB', date ? formatDate(date) : "");
        if (date) onFieldChange?.('DoB');
    }, [setPatientInfo, onFieldChange]);

    const handleGuardianChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const key = e.target.dataset.guardianField as keyof GuardianInput | undefined;
        if (!key) return;
        const { value } = e.target;
        setPatientInfo("guardian", { ...usePatientModal.getState().patientInfo.guardian, [key]: value });
        onFieldChange?.(GUARDIAN_ERROR_FIELDS[key]);
    }, [setPatientInfo, onFieldChange]);

    const handleDirectPaymentChange = useCallback((checked: boolean) => {
        setPatientInfo('directPayment', checked);
    }, [setPatientInfo]);

    return (
        <div className="grid grid-cols-2 gap-4 my-4">
            {/* First Name Select */}
            <div>
                <Label htmlFor="firstName" className="text-xs font-normal">Prénom</Label>
                <Input
                    id="firstName"
                    name="firstName"
                    disabled={disabled}
                    required
                    maxLength={PATIENT_TEXT_MAX_LENGTH}
                    aria-invalid={!!errors.firstName}
                    aria-describedby={errors.firstName ? "firstName-error" : undefined}
                    value={patientInfo.firstName}
                    placeholder="Ex. : Jeanne"
                    onChange={handleChange}
                />
                <FieldError id="firstName-error" message={errors.firstName} />
            </div>
            {/* Last Name Select */}
            <div>
                <Label htmlFor="lastName" className="text-xs font-normal">Nom</Label>
                <Input
                    id="lastName"
                    name="lastName"
                    disabled={disabled}
                    required
                    maxLength={PATIENT_TEXT_MAX_LENGTH}
                    aria-invalid={!!errors.lastName}
                    aria-describedby={errors.lastName ? "lastName-error" : undefined}
                    value={patientInfo.lastName}
                    placeholder="Ex. : Dupont"
                    onChange={handleChange}
                />
                <FieldError id="lastName-error" message={errors.lastName} />
            </div>
            {/* Email Select */}
            <div className="col-span-2">
                <Label htmlFor="email" className="text-xs font-normal">E-mail</Label>
                <Input
                    id="email"
                    name="email"
                    type="email"
                    disabled={disabled}
                    required
                    maxLength={PATIENT_TEXT_MAX_LENGTH}
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    value={patientInfo.email}
                    placeholder="Ex. : jeanne.dupont@exemple.fr"
                    onChange={handleChange}
                />
                <FieldError id="email-error" message={errors.email} />
            </div>
            {/* Date of Birth Select */}
            <div className="col-span-2">
                <Label id={dobLabelId} className="text-xs font-normal">Date de naissance</Label>
                <DateSelect
                    disabled={disabled}
                    labelledBy={dobLabelId}
                    minYear={dobMinYear}
                    maxYear={currentYear}
                    onChange={handleDateOfBirthChange}
                    value={patientInfo.DoB}
                />
                <FieldError message={errors.DoB} />
            </div>
            {/* Champs facultatifs du dossier (étape F1.3) */}
            {OPTIONAL_FIELDS.map(({ name, label, type, placeholder, autoComplete }) => (
                <div key={name} className="col-span-2">
                    <Label htmlFor={name} className="text-xs font-normal">{label}</Label>
                    <Input
                        id={name}
                        name={name}
                        type={type}
                        disabled={disabled}
                        maxLength={PATIENT_TEXT_MAX_LENGTH}
                        autoComplete={autoComplete}
                        aria-invalid={!!errors[name]}
                        aria-describedby={errors[name] ? `${name}-error` : undefined}
                        value={patientInfo[name]}
                        placeholder={placeholder}
                        onChange={handleChange}
                    />
                    <FieldError id={`${name}-error`} message={errors[name]} />
                </div>
            ))}
            {/* Responsable légal */}
            <div className="col-span-2 rounded-lg border border-border">
                <button
                    type="button"
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors duration-150 ease-out hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                    aria-expanded={guardianOpen}
                    aria-controls={guardianSectionId}
                    disabled={disabled}
                    onClick={() => setGuardianOpen((open) => !open)}
                >
                    Responsable légal
                    <ChevronDown
                        aria-hidden
                        className={cn("size-4 text-muted-foreground transition-transform duration-150 ease-out", guardianOpen && "rotate-180")}
                    />
                </button>
                <div
                    id={guardianSectionId}
                    className={cn("grid-cols-2 gap-4 border-t border-border p-3", guardianOpen ? "grid" : "hidden")}
                >
                    {GUARDIAN_FIELDS.map(({ key, label, type, placeholder, span }) => {
                        const errorField = GUARDIAN_ERROR_FIELDS[key];
                        const inputId = `guardian-${key}`;
                        return (
                            <div key={key} className={cn(span && "col-span-2")}>
                                <Label htmlFor={inputId} className="text-xs font-normal">{label}</Label>
                                <Input
                                    id={inputId}
                                    data-guardian-field={key}
                                    type={type}
                                    disabled={disabled}
                                    maxLength={PATIENT_TEXT_MAX_LENGTH}
                                    autoComplete="off"
                                    aria-invalid={!!errors[errorField]}
                                    aria-describedby={errors[errorField] ? `${inputId}-error` : undefined}
                                    value={patientInfo.guardian[key]}
                                    placeholder={placeholder}
                                    onChange={handleGuardianChange}
                                />
                                <FieldError id={`${inputId}-error`} message={errors[errorField]} />
                            </div>
                        );
                    })}
                </div>
            </div>
            {/* Direct Payment Select */}
            <div className="col-span-2 flex items-center gap-2">
                <Checkbox
                    id="directPayment"
                    aria-describedby={directPaymentHintId}
                    disabled={disabled}
                    checked={patientInfo.directPayment}
                    onCheckedChange={(checked: boolean) => handleDirectPaymentChange(checked === true)}
                />
                <div className="flex flex-col">
                    <Label htmlFor="directPayment" className="text-xs font-normal">Paiement direct</Label>
                    <span id={directPaymentHintId} className="text-xs text-muted-foreground">Le patient règle à chaque séance, pas de facture mensuelle</span>
                </div>
            </div>
        </div>
    )
}

export default PatientForm;