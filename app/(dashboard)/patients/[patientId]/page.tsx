"use client";

import PatientForm, { validatePatientForm } from "@/components/patient-form";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { patientToInfo, usePatientModal } from "@/store/use-patient-modal";
import { useQuery } from "convex/react";
import { ArrowLeft, Pencil, Save, X } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import PatientNotes from "../components/patient-notes";
import PatientSeances from "../components/patient-seances";
import { PaymentCertificateDialog } from "../components/payment-certificate-dialog";
import { PatientReminders } from "../components/patient-reminders";
import { PatientWaitlist } from "../components/patient-waitlist";
import { calculateAge, cn, formatDateToFrLocale } from "@/lib/utils";
import PatientStatus from "../../_components/patient-status";
import { toast } from "sonner";
import { convexErrorMessage } from "@/lib/convex-error";
import { NotFoundState } from "@/components/not-found-state";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import type { PatientFieldErrors } from "@/convex/lib/patientValidation";
import type { Doc } from "@/convex/_generated/dataModel";

type PatientDetailsProps = {
    patient: Doc<"patients">;
    /** Patient mineur : le responsable légal est affiché même s'il n'est pas renseigné. */
    isMinor: boolean;
};

// Lecture seule : valeurs en texte plein contraste, sans champs désactivés (T12, V9).
const PatientDetails = ({ patient, isMinor }: PatientDetailsProps) => {
    const { guardian } = patient;
    const items = [
        { label: "Prénom", value: patient.firstName, span: false },
        { label: "Nom", value: patient.lastName, span: false },
        { label: "E-mail", value: patient.email, span: true },
        { label: "Date de naissance", value: patient.DoB ? formatDateToFrLocale(patient.DoB) : "", span: true },
        { label: "Téléphone", value: patient.phone ?? "", span: true },
        { label: "Adresse", value: patient.address ?? "", span: true },
        { label: "Médecin prescripteur", value: patient.referrer ?? "", span: true },
        { label: "Motif de consultation", value: patient.reason ?? "", span: true },
        { label: "Paiement direct", value: patient.directPayment ? "Oui" : "Non", span: true },
        ...(guardian
            ? [
                { label: "Responsable légal", value: `${guardian.name} (${guardian.relation})`, span: true },
                { label: "E-mail du responsable légal", value: guardian.email ?? "", span: false },
                { label: "Téléphone du responsable légal", value: guardian.phone ?? "", span: false },
            ]
            : isMinor
                ? [{ label: "Responsable légal", value: "", span: true }]
                : []),
    ];

    return (
        <dl className="my-4 grid grid-cols-2 gap-4">
            {items.map(({ label, value, span }) => (
                <div key={label} className={cn("flex min-w-0 flex-col gap-1", span && "col-span-2")}>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className={cn("break-words text-sm", value ? "text-foreground" : "text-muted-foreground")}>
                        {value || "Non renseigné"}
                    </dd>
                </div>
            ))}
        </dl>
    );
};

const PatientPage = () => {
    // L'id vient de l'URL : find_by_route_id renvoie null s'il est mal formé ou inconnu.
    const { patientId } = useParams<{ patientId: string }>();
    const patient = useQuery(api.patients.find_by_route_id, { id: patientId });
    const updatePatient = useApiMutation(api.patients.update);
    const { loadPatientInfo, patientInfo } = usePatientModal();
    const [editing, setEditing] = useState<boolean>(false);
    const [errors, setErrors] = useState<PatientFieldErrors>({});

    // Remplit le formulaire avec les valeurs enregistrées (chargement et "Annuler").
    const resetForm = useCallback(() => {
        if (patient) loadPatientInfo(patientToInfo(patient));
        setErrors({});
    }, [patient, loadPatientInfo]);

    useEffect(() => {
        resetForm();
    }, [resetForm]);

    // Le formulaire n'est monté qu'en édition : le focus va sur son premier champ à l'ouverture.
    useEffect(() => {
        if (editing) document.getElementById("firstName")?.focus();
    }, [editing]);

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
            toast.success("Les informations du patient ont été mises à jour")
            setEditing(false);
        } catch (error) {
            // Pas de log de l'erreur brute : une erreur de validation recopie les données du patient.
            toast.error(
                convexErrorMessage(error, "Les informations du patient n'ont pas pu être mises à jour. Réessayez.")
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
        <PageContainer>
            <div className="flex flex-col items-start gap-2">
                <Button variant="ghost" size="sm" asChild className="-ml-3">
                    <Link href="/patients">
                        <ArrowLeft />
                        Patients
                    </Link>
                </Button>
                <PageHeader
                    className="w-full"
                    title={
                        <>
                            {patient.firstName} {patient.lastName}
                            {age !== null && (
                                <span className="ml-2 font-normal text-muted-foreground tabular">
                                    {age} ans
                                </span>
                            )}
                        </>
                    }
                    description={<PatientStatus status={patient.status} />}
                />
            </div>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left Section */}
                <section className="flex flex-col gap-6 rounded-xl border bg-card p-8 shadow-card">
                    {editing ? (
                        <PatientForm disabled={false} errors={errors} onFieldChange={clearError} />
                    ) : (
                        <>
                            <PatientDetails patient={patient} isMinor={age !== null && age < 18} />
                            <PatientReminders patientId={patient._id} reminders={patient.reminders} />
                            <PatientWaitlist patientId={patient._id} status={patient.status} waitlist={patient.waitlist} />
                        </>
                    )}
                    <div>
                        {!editing ? (
                            <div className="flex flex-wrap gap-3">
                                <Button onClick={() => setEditing(true)}>
                                    <Pencil />
                                    Modifier les informations personnelles
                                </Button>
                                <PaymentCertificateDialog
                                    patientId={patient._id}
                                    firstName={patient.firstName}
                                    lastName={patient.lastName}
                                />
                            </div>
                        ) : (
                            <div className="flex gap-4">
                                <Button
                                    variant={"outline"}
                                    onClick={() => {
                                        resetForm();
                                        setEditing(false);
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
        </PageContainer>

    )
}

export default PatientPage;