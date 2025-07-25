"use client";

import PatientForm from "@/components/patient-form";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { usePatientModal } from "@/store/use-patient-modal";
import { useQuery } from "convex/react";
import { ClipboardPlus, Save, X } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import PatientNotes from "../components/patient-notes";
import { calculateAge } from "@/lib/utils";
import PatientStatus from "../../_components/patient-status";
import { toast } from "sonner";

const PatientPage = () => {
    const { patientId } = useParams();
    const patient = useQuery(api.patients.get_by_id, { id: patientId as Id<"patients">});
    const updatePatient = useApiMutation(api.patient.update);
    const { setPatientInfo, patientInfo } = usePatientModal();
    const [disabled, setDisabled] = useState<boolean>(true);

    useEffect(() => {
        if (patient) {
            const { firstName, lastName, email, DoB } = patient;
            setPatientInfo("firstName", firstName);
            setPatientInfo("lastName", lastName);
            setPatientInfo("email", email);
            setPatientInfo("DoB", DoB);
        }
    }, [patient, setPatientInfo]);

    const onUpdatePatient = async () => {
        try {
            updatePatient.mutate({ id: patient?._id, ...patientInfo });
            toast.success("Les informations du patient ont été mise à jour !")
        } catch (error) {
            console.error(error);
        }
    };

    if (!patient) {
        return <div>Loading...</div>;
    }

    return (
        <div className="h-full flex gap-4">
            {/* Left Section */}
            <div className="flex flex-col h-full w-1/2 p-12 gap-3 shadow-right-md border-r">
                <div className="flex flex-col gap-2 items-start">
                    <h2 className="font-medium text-2xl">
                        {patient?.firstName} {patient?.lastName},
                        <span className="text-muted-foreground ml-2">
                            {calculateAge(patient.DoB)} ans
                        </span>
                    </h2>
                    <PatientStatus patientId={patient._id} status={patient.status as "active" | "completed" | "pending"} />
                </div>
                <PatientForm disabled={disabled}/>
                <div>
                    {disabled ? (
                        <Button onClick={() => setDisabled(!disabled)}>
                            <ClipboardPlus size={24} />
                            Modifier les informations personnelles
                        </Button>
                    ) : (
                        <div className="flex gap-4">
                            <Button variant={"outline"} onClick={() => setDisabled(!disabled)}><X />Annuler</Button>

                            <Button onClick={onUpdatePatient}><Save />Enregistrer</Button>
                        </div>
                    )}
                </div>
            </div>
            {/* Right Section */}
            <PatientNotes patientId={patient?._id} />
        </div>

    )
}

export default PatientPage;