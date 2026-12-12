import { cn, timeToMinutes } from "@/lib/utils";
import { seanceSplit } from "@/convex/lib/split";
import { SeanceActions } from "./seance-actions";
import type { AgendaSeance } from "./agenda";

const calculateEndTime = (startTime: string, durationMinutes: number): string => {
    const [hours = 0, minutes = 0] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
};

type SeanceProps = Pick<AgendaSeance, "_id" | "patientId" | "date" | "time" | "duration" | "type" | "patient" | "note"
    | "split" | "parentSeanceId" | "childSeanceId">;

const Seance = ({ seance }: { seance: SeanceProps }) => {
    const { patient } = seance;
    const startMinutes = timeToMinutes(seance.time) - timeToMinutes("08:00");
    const durationMinutes = seance.duration;
    const heightInRems = (durationMinutes / 15) * 1;
    const topInRems = (startMinutes / 15) * 1;
    const endTime = calculateEndTime(seance.time, durationMinutes);

    return (
        <SeanceActions
            id={seance._id}
            side="right"
            date={seance.date}
            time={seance.time}
            duration={durationMinutes}
            patientId={seance.patientId}
            existingNote={seance.note}
            isSplit={seanceSplit(seance) !== undefined}
        >
            <button
                className={cn(
                    "absolute left-0 right-0 z-[1] mx-1 rounded-md border-l-[3px] px-2 py-1 text-left",
                    "text-xs font-medium overflow-hidden",
                    "flex flex-col gap-1 cursor-pointer",
                    "transition-[transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-lift",
                    seance.type === "Bilan"
                        ? "border-l-brand bg-brand text-white"
                        : "border-l-gold bg-primary text-primary-foreground",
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
                            {patient ? `${patient.firstName} ${patient.lastName}` : "Patient introuvable"}
                        </div>
                        <div className="font-mono text-[11px] opacity-90">
                            {seance.time}–{endTime}
                        </div>
                        <div className="text-[10px] truncate opacity-80">
                            {seance.type}
                        </div>
                    </div>
            </button>
        </SeanceActions>
    )
};

export default Seance;