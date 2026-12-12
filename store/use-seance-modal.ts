import { create } from "zustand";
import type { Doc } from "@/convex/_generated/dataModel";
import type { SeanceType } from "@/convex/lib/seanceType";

export type RecurrenceFrequency = "weekly" | "biweekly";

// Champs de séance repris du schéma Convex ; `type` et `duration` valent "" tant que rien n'est choisi.
// La date et l'heure vivent dans l'état local du modal (source unique), pas ici.
export type SeanceInfo = Pick<Doc<"seances">, "duration"> & {
  type: SeanceType | "";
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
    duration: "",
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
