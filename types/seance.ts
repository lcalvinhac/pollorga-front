import { Id } from "@/convex/_generated/dataModel";

export interface SeanceProps {
    _id: Id<"seances">;
    patientId: Id<"patients">;
    date: string;
    time: string;
    duration: string;
    type: "Bilan" | "Séance";
}
