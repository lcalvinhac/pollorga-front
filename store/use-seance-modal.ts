import { create } from "zustand";
import type { Doc } from "@/convex/_generated/dataModel";

export type RecurrenceFrequency = "weekly" | "biweekly";

// Champs de séance repris du schéma Convex ; `type` et `duration` valent "" tant que rien n'est choisi.
export type SeanceInfo = Pick<Doc<"seances">, "date" | "time" | "duration" | "type"> & {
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
    date: "",
    time: "",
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
