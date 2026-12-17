import type { Id } from "@/convex/_generated/dataModel";
import type { PatientRow } from "./patients-list";
import { useRouter } from "next/navigation";
import { parseLocalDate } from "@/lib/utils";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { ArrowRight } from "lucide-react";

type Billing = PatientRow["billing"];

interface SeanceStatusProps {
    patientId: Id<"patients">;
    billing: Billing;
}

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

const calculateBillingStatus = (billing: Billing): { text: string, variant: BadgeVariant } => {
    if (billing.count === 0) return { text: "Aucune séance", variant: "neutral" };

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
        return { text: "En retard", variant: "danger" };
    }
    if (allBilled && allPayed) {
        return { text: "Payé", variant: "success" };
    }
    if (allBilled && somePayed) {
        return { text: "Paiement partiel", variant: "info" };
    }
    if (noBilledOrPayed) {
        return { text: "À facturer", variant: "warning" };
    }

    return { text: "En cours", variant: "info" };
};

const SeanceStatus = ({ patientId, billing }: SeanceStatusProps) => {
    const router = useRouter();

    const status = calculateBillingStatus(billing);

    return (
        <Badge variant={status.variant} asChild>
            <button
                type="button"
                className="group"
                onClick={() => router.push(`/facturation/${patientId}`)}
            >
                {status.text}
                <ArrowRight aria-hidden="true" className="hidden size-3 group-hover:block group-focus-visible:block" />
            </button>
        </Badge>
    )
}

export default SeanceStatus;