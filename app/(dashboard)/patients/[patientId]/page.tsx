"use client";

import PatientForm, { validatePatientForm } from "@/components/patient-form";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { usePatientModal } from "@/store/use-patient-modal";
import { useQuery } from "convex/react";
import { ArrowLeft, ClipboardPlus, Save, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import PatientNotes from "../components/patient-notes";
import PatientSeances from "../components/patient-seances";
import { calculateAge } from "@/lib/utils";
import PatientStatus from "../../_components/patient-status";
import { toast } from "sonner";
import { convexErrorMessage } from "@/lib/convex-error";
import { NotFoundState } from "@/components/not-found-state";
import type { PatientFieldErrors } from "@/convex/lib/patientValidation";

const PatientPage = () => {
    // L'id vient de l'URL : find_by_route_id renvoie null s'il est mal formé ou inconnu.
    const { patientId } = useParams<{ patientId: string }>();
    const patient = useQuery(api.patients.find_by_route_id, { id: patientId });
    const updatePatient = useApiMutation(api.patients.update);
    const { setPatientInfo, patientInfo } = usePatientModal();
    const [disabled, setDisabled] = useState<boolean>(true);
    const [errors, setErrors] = useState<PatientFieldErrors>({});

    // Remplit le formulaire avec les valeurs enregistrées (chargement et "Annuler").
    const resetForm = useCallback(() => {
        if (patient) {
            const { firstName, lastName, email, DoB, directPayment } = patient;
            setPatientInfo("firstName", firstName);
            setPatientInfo("lastName", lastName);
            setPatientInfo("email", email);
            setPatientInfo("DoB", DoB);
            setPatientInfo("directPayment", directPayment);
        }
        setErrors({});
    }, [patient, setPatientInfo]);

    useEffect(() => {
        resetForm();
    }, [resetForm]);

    // Un champ modifié efface son message d'erreur.
    const clearError = useCallback((field: keyof PatientFieldErrors) =>
        setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current)), []);

    const onUpdatePatient = async () => {
        if (!patient) return;
        const fieldErrors = validatePatientForm(patientInfo);
        setErrors(fieldErrors);
        const firstError = Object.values(fieldErrors)[0];
        if (firstError) {
            toast.error(firstError);
            return;
        }
        try {
            await updatePatient.mutate({
                id: patient._id,
                ...patientInfo,
            });
            toast.success("Les informations du patient ont été mise à jour !")
            setDisabled(true);
        } catch (error) {
            // Pas de log de l'erreur brute : une erreur de validation recopie les données du patient.
            toast.error(
                convexErrorMessage(error, "Les informations du patient n'ont pas pu être mises à jour...")
            );
        }
    };

    if (patient === null) {
        return (
            <NotFoundState
                title="Patient introuvable"
                description="Ce patient n'existe pas ou a été supprimé."
                backHref="/patients"
                backLabel="Retour aux patients"
            />
        );
    }

    if (patient === undefined) {
        return (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Chargement du patient…
            </div>
        );
    }

    const age = calculateAge(patient.DoB);

    return (
        <div className="grid h-full grid-cols-1 content-start gap-6 overflow-y-auto p-8 lg:grid-cols-2">
            <div className="lg:col-span-2">
                <Button variant="ghost" size="sm" asChild className="-ml-3">
                    <Link href="/patients">
                        <ArrowLeft />
                        Patients
                    </Link>
                </Button>
            </div>
            {/* Left Section */}
            <section className="flex flex-col gap-6 rounded-xl border bg-card p-8 shadow-card">
                <div className="flex flex-col items-start gap-3">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {patient?.firstName} {patient?.lastName}
                        {age !== null && (
                            <span className="ml-2 font-normal text-muted-foreground tabular">
                                {age} ans
                            </span>
                        )}
                    </h1>
                    <PatientStatus status={patient.status} />
                </div>
                <PatientForm disabled={disabled} errors={errors} onFieldChange={clearError} />
                <div>
                    {disabled ? (
                        <Button onClick={() => setDisabled(!disabled)}>
                            <ClipboardPlus />
                            Modifier les informations personnelles
                        </Button>
                    ) : (
                        <div className="flex gap-4">
                            <Button
                                variant={"outline"}
                                onClick={() => {
                                    resetForm();
                                    setDisabled(true);
                                }}
                            >
                                <X />Annuler
                            </Button>

                            <Button onClick={onUpdatePatient}><Save />Enregistrer</Button>
                        </div>
                    )}
                </div>
            </section>
            {/* Right Section */}
            <div className="flex min-h-0 flex-col gap-6">
                <PatientSeances patientId={patient._id} />
                <PatientNotes patientId={patient._id} />
            </div>
        </div>

    )
}

export default PatientPage;