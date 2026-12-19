import { create } from "zustand";
import type { Doc } from "@/convex/_generated/dataModel";
import type { PatientRecordInput } from "@/convex/lib/patientValidation";

// Les champs facultatifs du dossier (étape F1.3) sont saisis en chaînes, vides si absents.
export type PatientInfo =
    Pick<Doc<"patients">, "firstName" | "lastName" | "email" | "DoB" | "directPayment"> & PatientRecordInput;

/** Valeurs du formulaire pour un patient enregistré (un champ absent devient une chaîne vide). */
export function patientToInfo(patient: Doc<"patients">): PatientInfo {
    return {
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        DoB: patient.DoB,
        directPayment: patient.directPayment,
        phone: patient.phone ?? "",
        address: patient.address ?? "",
        referrer: patient.referrer ?? "",
        reason: patient.reason ?? "",
        guardian: {
            name: patient.guardian?.name ?? "",
            relation: patient.guardian?.relation ?? "",
            email: patient.guardian?.email ?? "",
            phone: patient.guardian?.phone ?? "",
        },
    };
}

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
    /** Remplace tout le formulaire (page d'un patient : chargement et "Annuler"). */
    loadPatientInfo: (info: PatientInfo) => void;
}

const defaultPatientInfos: PatientInfo = {
    firstName: "",
    lastName: "",
    email: "",
    DoB: "",
    directPayment: false,
    phone: "",
    address: "",
    referrer: "",
    reason: "",
    guardian: { name: "", relation: "", email: "", phone: "" },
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
    })),
    loadPatientInfo: (info) => set({ patientInfo: info }),
}))
