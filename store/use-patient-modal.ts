import { create } from "zustand";
import type { Doc } from "@/convex/_generated/dataModel";

export type PatientInfo = Pick<Doc<"patients">, "firstName" | "lastName" | "email" | "DoB" | "directPayment">;

interface IPatientModal {
    isOpen: boolean;
    patientInfo: PatientInfo;
    onOpen: () => void;
    onClose: () => void;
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
    onOpen: () => set({ isOpen: true, patientInfo: defaultPatientInfos}),
    onClose: () => set({ isOpen: false, patientInfo: defaultPatientInfos }),
    setPatientInfo: (name, value) => set((state) => ({
        patientInfo: {
            ...state.patientInfo,
            [name]: value
        },
    }))
}))
