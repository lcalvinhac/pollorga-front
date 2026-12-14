import { usePatientModal, type PatientInfo } from "@/store/use-patient-modal";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import React, { useCallback, useId } from "react";
import DateSelect from "./date-select";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/utils";
import {
    PATIENT_TEXT_MAX_LENGTH,
    validatePatientFields,
    type PatientFieldErrors,
} from "@/convex/lib/patientValidation";
import { FieldError } from "./field-error";

const TEXT_FIELDS = ["firstName", "lastName", "email"] as const satisfies readonly (keyof PatientInfo)[];
type TextField = (typeof TEXT_FIELDS)[number];

const isTextField = (name: string): name is TextField =>
    (TEXT_FIELDS as readonly string[]).includes(name);

/**
 * Erreurs du formulaire, champ par champ ; un objet vide s'il est valide. La validation native
 * du navigateur est désactivée (`noValidate`) pour afficher les messages sous les champs.
 */
export function validatePatientForm(info: PatientInfo): PatientFieldErrors {
    const errors = validatePatientFields(info);
    if (!info.firstName.trim()) errors.firstName = "Veuillez renseigner le prénom.";
    if (!info.DoB) errors.DoB = "Veuillez renseigner la date de naissance.";
    return errors;
}

// Plage d'années pour la date de naissance : de 120 ans à l'année en cours.
const DOB_MAX_AGE = 120;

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
                    placeholder="Jeanne"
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
                    placeholder="Dupont"
                    onChange={handleChange}
                />
                <FieldError id="lastName-error" message={errors.lastName} />
            </div>
            {/* Email Select */}
            <div className="col-span-2">
                <Label htmlFor="email" className="text-xs font-normal">Email</Label>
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
                    placeholder="jeanne.dupont@exemple.fr"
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
                    <Label htmlFor="directPayment" className="text-xs font-normal">Règlement direct</Label>
                    <span id={directPaymentHintId} className="text-xs text-muted-foreground">Le patient règle à chaque séance, pas de facture mensuelle</span>
                </div>
            </div>
        </div>
    )
}

export default PatientForm;