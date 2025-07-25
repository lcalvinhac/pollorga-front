import { create,  } from "zustand";

export interface PatientInfo {
    firstName: string;
    lastName: string;
    email: string;
    DoB: string;
    directPayment?: boolean;
}

interface IPatientModal {
    isOpen: boolean;
    patientInfo: PatientInfo;
    onOpen: () => void;
    onClose: () => void;
    setPatientInfo: (name: keyof PatientInfo, value: string | boolean) => void;
}

const defaultPatientInfos = {
    firstName: "",
    lastName: "",
    email: "",
    DoB: "",
    directPayment: false,
}


export const usePatientModal = create<IPatientModal>((set) => ({
    disabled: false,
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