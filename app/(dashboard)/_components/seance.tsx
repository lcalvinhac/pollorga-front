import { api } from "@/convex/_generated/api";
import { cn, durationToMinutes, timeToMinutes } from "@/lib/utils";
import { useQuery } from "convex/react";
import { SeanceActions } from "./seance-actions";
import { SeanceProps } from "@/types/seance";

const calculateEndTime = (startTime: string, durationMinutes: number): string => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
};

const Seance = ({ seance }: { seance: SeanceProps }) => {
    const patient = useQuery(api.patients.get_by_id, { id: seance.patientId });
    const startMinutes = timeToMinutes(seance.time) - timeToMinutes("08:00");
    const durationMinutes = durationToMinutes(seance.duration);
    const heightInRems = (durationMinutes / 15) * 1;
    const topInRems = (startMinutes / 15) * 1;
    const endTime = calculateEndTime(seance.time, durationMinutes);

    return (
        <SeanceActions
            id={seance._id}
            side="right"
            date={seance.date}
            time={seance.time}
            duration={seance.duration}
            patientId={seance.patientId}
        >
            <button
                className={cn(
                    "absolute left-0 right-0 mx-1 rounded-md px-2 py-1 text-left",
                    "text-white text-xs font-medium",
                    "overflow-hidden",
                    "flex flex-col gap-1",
                    "hover:opacity-90 cursor-pointer",
                    `${seance.type === "Bilan" ? "bg-secondary" : "bg-background"}`,
                )}
                style={{
                    top: `${topInRems}rem`,
                    height: `${heightInRems}rem`,
                }}
                onClick={(e) => e.preventDefault()}
                >
                    <div className={cn(
                        "flex",
                        heightInRems > 3 ? "flex-col gap-1" : "h-full items-center justify-between",
                    )}>
                        <div>
                            {patient?.firstName} {patient?.lastName}
                        </div>
                        <div className="font-bold">
                            {seance.time} - {endTime}
                        </div>
                        <div className="text-[10px] truncate">
                            {seance.type}
                        </div>
                    </div>
            </button>
        </SeanceActions>
    )
};

export default Seance;