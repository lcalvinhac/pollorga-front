import { create } from "zustand";

export type RecurrenceFrequency = "weekly" | "biweekly";

// Champs de séance ; `type` vaut "" et `duration` (en minutes) vaut null tant que rien n'est choisi.
// `type` : le libellé d'un tarif actif du compte (étape F2.4).
// La date et l'heure vivent dans l'état local du modal (source unique), pas ici.
export type SeanceInfo = {
  type: string;
  duration: number | null;
  isRecurring: boolean;
  recurrenceFrequency?: RecurrenceFrequency;
  recurrenceCount?: number;
};

interface ISeanceModal {
    isOpen: boolean;
    seanceInfo: SeanceInfo;
    onOpen: () => void;
    onClose: () => void;
    setSeanceInfo: <K extends keyof SeanceInfo>(name: K, value: SeanceInfo[K]) => void;
}

const defaultSeanceInfos: SeanceInfo = {
    type: "",
    duration: null,
    isRecurring: false,
    recurrenceFrequency: undefined,
    recurrenceCount: undefined
}

export const useSeanceModal = create<ISeanceModal>((set) => ({
    isOpen: false,
    seanceInfo: defaultSeanceInfos,
    onOpen: () => set({ isOpen: true }),
    onClose: () => set({ isOpen: false, seanceInfo: defaultSeanceInfos }),
    setSeanceInfo: (name, value) => set((state) => ({
        seanceInfo: {
            ...state.seanceInfo,
            [name]: value
        },
    })),
}))
