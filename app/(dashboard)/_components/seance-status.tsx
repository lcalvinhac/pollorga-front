import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useRouter } from "next/navigation";

interface SeanceStatusProps {
    patientId: string;
}

interface SeanceWithBilling {
    _id: Id<"seances">;
    patientId: Id<"patients">;
    date: string;
    isBilled: boolean;
    isPayed: boolean;
}

const SeanceStatus = ({ patientId }: SeanceStatusProps) => {
    const router = useRouter();
    const seances = useQuery(api.seance.seance_by_patient_id, { id: patientId as Id<"patients"> });

    type ColorType = "blue" | "green" | "orange" | "red" | "gray";

    const calculateBillingStatus = (seances: SeanceWithBilling[]): { text: string, color: ColorType } => {
        if (!seances || seances.length === 0) return { text: "Aucune séance", color: "gray" };

        const allBilled = seances.every(s => s.isBilled);
        const allPayed = seances.every(s => s.isPayed);
        const somePayed = seances.some(s => s.isPayed);
        const noBilledOrPayed = seances.every(s => !s.isBilled && !s.isPayed);

        // Check for overdue payments
        const currentDate = new Date();
        const oneMonthAgo = new Date();
        oneMonthAgo.setMonth(currentDate.getMonth() - 1);

        const hasOverdue = seances
            .filter(s => s.isBilled && !s.isPayed)
            .some(s => new Date(s.date) < oneMonthAgo);

        if (hasOverdue) {
            return { text: "En retard", color: "red" };
        }
        if (allBilled && allPayed) {
            return { text: "Payé", color: "green" };
        }
        if (allBilled && somePayed) {
            return { text: "Paiement partiel", color: "orange" };
        }
        if (noBilledOrPayed) {
            return { text: "À facturer", color: "blue" };
        }

        return { text: "En cours", color: "gray" };
    };

    const status = calculateBillingStatus(seances || []);

    const colorStyles = {
        blue: "text-[#3369DB] bg-[#EDF2FE]",
        green: "text-[#33DBA6] bg-[#E3FEF1]",
        orange: "text-[#FFA500] bg-[#FFF3E0]",
        red: "text-[#FF4444] bg-[#FFE8E8]",
        gray: "text-gray-600 bg-gray-100"
    };

    return (
        <div className="cursor-pointer flex justify-center" onClick={() => router.push(`/facturation/${patientId}`)}>
            <div className={`w-4/5 rounded-sm flex justify-center items-center px-3 py-1 gap-2 text-sm ${colorStyles[status.color]}`}>
                {status.text}
            </div>
        </div>
    )
}

export default SeanceStatus;