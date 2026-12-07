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
        blue: "text-brand bg-brand-soft",
        green: "text-success bg-success-soft",
        orange: "text-[hsl(38_70%_32%)] bg-gold-soft",
        red: "text-destructive bg-destructive-soft",
        gray: "text-muted-foreground bg-muted"
    };

    return (
        <button
            type="button"
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-[filter,transform] duration-150 hover:-translate-y-px hover:brightness-95 ${colorStyles[status.color]}`}
            onClick={() => router.push(`/facturation/${patientId}`)}
        >
            {status.text}
        </button>
    )
}

export default SeanceStatus;