import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { usePatientModal } from "@/store/use-patient-modal"
import React, { useCallback, useEffect, useState } from "react";
import { Dialog, DialogFooter, DialogClose, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import PatientForm, { validatePatientForm } from "../patient-form";
import { toast } from "sonner";
import { convexErrorMessage } from "@/lib/convex-error";
import type { PatientFieldErrors } from "@/convex/lib/patientValidation";



const PatientCreateModal = () => {
    const { isOpen, patientInfo, onClose, reset } = usePatientModal();
    const [errors, setErrors] = useState<PatientFieldErrors>({});

    const createPatient = useApiMutation(api.patients.create)

    // Un champ modifié efface son message d'erreur.
    const clearError = useCallback((field: keyof PatientFieldErrors) =>
        setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current)), []);

    // Les messages d'erreur ne survivent pas à la fermeture ; le brouillon, si.
    useEffect(() => {
        if (isOpen) setErrors({});
    }, [isOpen]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        const fieldErrors = validatePatientForm(patientInfo);
        setErrors(fieldErrors);
        const firstError = Object.values(fieldErrors)[0];
        if (firstError) {
            toast.error(firstError)
            return
        }

        try {

            await createPatient.mutate({ ...patientInfo })
            toast.success("Patient ajouté")
            onClose()
            reset()

        } catch (error) {
            // Pas de log de l'erreur brute : une erreur de validation recopie les données du patient.
            toast.error(
                convexErrorMessage(error, "Le patient n'a pas pu être ajouté. Réessayez.")
            )
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <form onSubmit={handleSubmit} noValidate className="flex flex-col">
                    <DialogHeader>
                        <DialogTitle>
                            Ajouter un patient
                        </DialogTitle>
                    </DialogHeader>
                    <PatientForm disabled={!isOpen} errors={errors} onFieldChange={clearError} />
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant={"link"}>Annuler</Button>
                        </DialogClose>
                        <Button disabled={createPatient.pending} type="submit">
                            Enregistrer
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default PatientCreateModal;
