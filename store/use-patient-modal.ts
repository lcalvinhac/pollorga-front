import { create } from "zustand";
import type { Doc } from "@/convex/_generated/dataModel";

export type PatientInfo = Pick<Doc<"patients">, "firstName" | "lastName" | "email" | "DoB" | "directPayment">;

interface IPatientModal {
    isOpen: boolean;
    patientInfo: PatientInfo;
    // Brouillon de création mis de côté à la fermeture (Échap ou "Annuler"), rouvert par `onOpen`.
    // Séparé de `patientInfo`, que la page d'un patient remplit aussi.
    draft: PatientInfo | null;
    onOpen: () => void;
    onClose: () => void;
    reset: () => void;
    setPatientInfo: <K extends keyof PatientInfo>(name: K, value: PatientInfo[K]) => void;
}

const defaultPatientInfos: PatientInfo = {
    firstName: "",
    lastName: "",
    email: "",
    DoB: "",
    directPayment: false,
}


export const usePatientModal = create<IPatientModal>((set) => ({
    isOpen: false,
    patientInfo: defaultPatientInfos,
    draft: null,
    // Rouvre le brouillon s'il y en a un, sinon un formulaire vide.
    onOpen: () => set((state) => ({ isOpen: true, patientInfo: state.draft ?? defaultPatientInfos })),
    // Ferme en mettant le formulaire de côté comme brouillon.
    onClose: () => set((state) => ({ isOpen: false, draft: state.patientInfo })),
    // Après un enregistrement réussi : plus de brouillon, formulaire vide.
    reset: () => set({ draft: null, patientInfo: defaultPatientInfos }),
    setPatientInfo: (name, value) => set((state) => ({
        patientInfo: {
            ...state.patientInfo,
            [name]: value
        },
    }))
}))
