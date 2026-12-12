import type { PatientStatus as PatientStatusValue } from "@/convex/lib/patientStatus";

interface PatientStatusProps {
    patientId: string;
    status: PatientStatusValue;
}

const statusConfig: Record<PatientStatusValue, { label: string; textColor: string; bgColor: string; dotColor: string }> = {
    active: {
        label: "Actif",
        textColor: "text-brand",
        bgColor: "bg-brand-soft",
        dotColor: "bg-brand"
    },
    completed: {
        label: "Terminé",
        textColor: "text-success",
        bgColor: "bg-success-soft",
        dotColor: "bg-success"
    },
    pending: {
        label: "En attente",
        textColor: "text-[hsl(38_70%_32%)]",
        bgColor: "bg-gold-soft",
        dotColor: "bg-gold"
    }
};

const PatientStatus = ({
    status
}: PatientStatusProps) => {
    const config = statusConfig[status] || statusConfig.pending;

    return (
        <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-0.5 text-xs font-medium ${config.textColor} ${config.bgColor}`}>
            <span className={`size-1.5 rounded-full ${config.dotColor}`}/>
            {config.label}
        </span>
    )
}

export default PatientStatus;