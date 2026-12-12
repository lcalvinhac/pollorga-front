import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { usePatientModal } from "@/store/use-patient-modal"
import React from "react";
import { Dialog, DialogFooter, DialogClose, DialogContent, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import PatientForm from "../patient-form";
import { toast } from "sonner";
import { ConvexError } from "convex/values";



const PatientCreateModal = () => {
    const { isOpen, patientInfo, onClose } = usePatientModal();

    const createPatient = useApiMutation(api.patients.create)

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()

        if (!patientInfo.DoB) {
            toast.error("Veuillez renseigner la date de naissance.")
            return
        }

        try {

            await createPatient.mutate({ ...patientInfo })
            toast.success("Patient ajouté !")
            onClose()

        } catch (error) {
            // Pas de log de l'erreur brute : une erreur de validation recopie les données du patient.
            toast.error(
                error instanceof ConvexError
                    ? String(error.data)
                    : "Le patient n'a pas pu être ajouté..."
            )
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <form onSubmit={handleSubmit} className="flex flex-col">
                    <DialogTitle>
                        Informations personnelles
                    </DialogTitle>
                    <PatientForm disabled={!isOpen} />
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant={"secondary"}>Annuler</Button>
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