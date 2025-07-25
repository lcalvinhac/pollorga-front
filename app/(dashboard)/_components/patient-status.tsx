interface PatientStatusProps {
    patientId: string;
    status: keyof typeof statusConfig;
}

const statusConfig = {
    active: {
        label: "Actif",
        textColor: "text-[#3369DB]",
        bgColor: "bg-[#EDF2FE]",
        dotColor: "bg-[#3369DB]"
    },
    completed: {
        label: "Terminé",
        textColor: "text-[#33DBA6]",
        bgColor: "bg-[#E3FEF1]",
        dotColor: "bg-[#33DBA6]"
    },
    pending: {
        label: "En attente",
        textColor: "text-[#DBA633]",
        bgColor: "bg-[#FEF6E3]",
        dotColor: "bg-[#DBA633]"
    }
} as const;

const PatientStatus = ({
    status
}: PatientStatusProps) => {
    const config = statusConfig[status] || statusConfig.pending;

    return (
        <div className="flex justify-center">
            <div className={`rounded-sm flex justify-center items-center px-3 py-1 gap-2 text-sm ${config.textColor} ${config.bgColor}`}>
                <div className={`h-[0.375rem] rounded-full aspect-square ${config.dotColor}`}/>
                {config.label}
            </div>
        </div>
    )
}

export default PatientStatus;