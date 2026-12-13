import { create } from "zustand";
import type { Doc } from "@/convex/_generated/dataModel";

export type PatientInfo = Pick<Doc<"patients">, "firstName" | "lastName" | "email" | "DoB" | "directPayment">;

interface IPatientModal {
    isOpen: boolean;
    patientInfo: PatientInfo;
    // Vrai tant qu'un brouillon de création n'est ni enregistré ni remis à zéro.
    hasDraft: boolean;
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
    hasDraft: false,
    // Repart d'un formulaire vide, sauf s'il reste un brouillon (fermé par Échap ou "Annuler").
    onOpen: () => set((state) => state.hasDraft
        ? { isOpen: true }
        : { isOpen: true, hasDraft: true, patientInfo: defaultPatientInfos }),
    // Ferme seulement : le brouillon est conservé jusqu'au prochain enregistrement.
    onClose: () => set({ isOpen: false }),
    reset: () => set({ hasDraft: false, patientInfo: defaultPatientInfos }),
    setPatientInfo: (name, value) => set((state) => ({
        patientInfo: {
            ...state.patientInfo,
            [name]: value
        },
    }))
}))
