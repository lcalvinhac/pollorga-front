import { usePatientModal } from "@/store/use-patient-modal";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import React, { useCallback } from "react";
import DateSelect from "./date-select";
import { Checkbox } from "@/components/ui/checkbox";

interface PatientFormProps {
    disabled: boolean;
}
const PatientForm = ({
    disabled
}: PatientFormProps) => {

    const { patientInfo, setPatientInfo } = usePatientModal();


    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        if (name in patientInfo) {
            setPatientInfo(name as keyof typeof patientInfo, value);
        }
    }, [patientInfo, setPatientInfo]);

    const handleDateOfBirthChange = useCallback((date: Date | null) => {
        if (date) {
            setPatientInfo('DoB', date.toISOString());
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
                <Label htmlFor="DoB" className="text-xs font-normal">Date de naissance</Label>
                <DateSelect
                    disabled={disabled}
                    onChange={handleDateOfBirthChange}
                    value={patientInfo.DoB}
                />
            </div>
            {/* Direct Payment Select */}
            <div className="col-span-2 flex items-center gap-2">
                <Checkbox
                    disabled={disabled}
                    checked={patientInfo.directPayment}
                    onCheckedChange={(checked: boolean) => handleDirectPaymentChange(checked === true)}
                />
                <Label htmlFor="directPayment" className="text-xs font-normal">Règlement direct</Label>

            </div>
        </div>
    )
}

export default PatientForm;