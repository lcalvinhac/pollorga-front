import type { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { useRouter } from "next/navigation";
import { parseLocalDate } from "@/lib/utils";

type Billing = FunctionReturnType<typeof api.patientList.list>[number]["billing"];

interface SeanceStatusProps {
    patientId: Id<"patients">;
    billing: Billing;
}

type ColorType = "blue" | "green" | "orange" | "red" | "gray";

const calculateBillingStatus = (billing: Billing): { text: string, color: ColorType } => {
    if (billing.count === 0) return { text: "Aucune séance", color: "gray" };

    const allBilled = billing.billedCount === billing.count;
    const allPayed = billing.payedCount === billing.count;
    const somePayed = billing.payedCount > 0;
    const noBilledOrPayed = billing.billedOrPayedCount === 0;

    // Facturée depuis plus d'un mois sans paiement
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

    const hasOverdue = billing.oldestUnpaidBilledDate !== null
        && parseLocalDate(billing.oldestUnpaidBilledDate) < oneMonthAgo;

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

const SeanceStatus = ({ patientId, billing }: SeanceStatusProps) => {
    const router = useRouter();

    const status = calculateBillingStatus(billing);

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