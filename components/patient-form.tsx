import { usePatientModal, type PatientInfo } from "@/store/use-patient-modal";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import React, { useCallback, useId } from "react";
import DateSelect from "./date-select";
import { Checkbox } from "@/components/ui/checkbox";
import { formatDate } from "@/lib/utils";

const TEXT_FIELDS = ["firstName", "lastName", "email"] as const satisfies readonly (keyof PatientInfo)[];
type TextField = (typeof TEXT_FIELDS)[number];

const isTextField = (name: string): name is TextField =>
    (TEXT_FIELDS as readonly string[]).includes(name);

// Plage d'années pour la date de naissance : de 120 ans à l'année en cours.
const DOB_MAX_AGE = 120;

interface PatientFormProps {
    disabled: boolean;
}
const PatientForm = ({
    disabled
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
        }
    }, [setPatientInfo]);

    const handleDateOfBirthChange = useCallback((date: Date | null) => {
        if (date) {
            setPatientInfo('DoB', formatDate(date));
        }
    }, [setPatientInfo]);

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
                    maxLength={60}
                    value={patientInfo.firstName}
                    placeholder="John"
                    onChange={handleChange}
                />
            </div>
            {/* Last Name Select */}
            <div>
                <Label htmlFor="lastName" className="text-xs font-normal">Nom</Label>
                <Input
                    id="lastName"
                    name="lastName"
                    disabled={disabled}
                    required
                    maxLength={60}
                    value={patientInfo.lastName}
                    placeholder="Doe"
                    onChange={handleChange}
                />
            </div>
            {/* Email Select */}
            <div className="col-span-2">
                <Label htmlFor="email" className="text-xs font-normal">Email</Label>
                <Input
                    id="email"
                    name="email"
                    disabled={disabled}
                    required
                    maxLength={60}
                    value={patientInfo.email}
                    placeholder="john.doe@example.com"
                    onChange={handleChange}
                />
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