import { create } from "zustand";

interface SeanceInfo {
  date: string;
  time: string;
  duration: string;
  type: string;
  isRecurring: boolean;
  recurrenceFrequency?: 'weekly' | 'biweekly';
  recurrenceCount?: number;
}

interface ISeanceModal {
    isOpen: boolean;
    seanceInfo: SeanceInfo;
    onOpen: () => void;
    onClose: () => void;
    setSeanceInfo: (name: keyof SeanceInfo, value: string) => void;
}

const defaultSeanceInfos = {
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