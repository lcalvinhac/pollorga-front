import { Badge, type BadgeProps } from "@/components/ui/badge";
import type { PatientStatus as PatientStatusValue } from "@/convex/lib/patientStatus";

interface PatientStatusProps {
    status: PatientStatusValue;
}

const statusConfig: Record<PatientStatusValue, { label: string; variant: NonNullable<BadgeProps["variant"]> }> = {
    active: { label: "Actif", variant: "info" },
    completed: { label: "Terminé", variant: "success" },
    pending: { label: "En attente", variant: "warning" }
};

const PatientStatus = ({
    status
}: PatientStatusProps) => {
    const config = statusConfig[status] || statusConfig.pending;

    return (
        <Badge variant={config.variant} dot>
            {config.label}
        </Badge>
    )
}

export default PatientStatus;
