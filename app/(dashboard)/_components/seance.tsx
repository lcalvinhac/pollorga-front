import { cn, minutesToTime, timeToMinutes } from "@/lib/utils";
import { isBilanType } from "@/lib/seance";
import { SeanceActions } from "./seance-actions";
import type { AgendaSeance } from "./agenda";

type SeanceProps = Pick<AgendaSeance, "_id" | "patientId" | "date" | "time" | "duration" | "type" | "patient" | "note"
    | "split">;

const Seance = ({ seance, isPhone }: { seance: SeanceProps; isPhone: boolean }) => {
    const { patient } = seance;
    const patientName = patient ? `${patient.firstName} ${patient.lastName}` : null;
    const startMinutes = timeToMinutes(seance.time) - timeToMinutes("08:00");
    const durationMinutes = seance.duration;
    const heightInRems = (durationMinutes / 15) * 1;
    const topInRems = (startMinutes / 15) * 1;
    const endTime = minutesToTime(timeToMinutes(seance.time) + durationMinutes);

    return (
        <SeanceActions
            id={seance._id}
            // À droite, le menu sort de l'écran sur un téléphone (colonne unique).
            side={isPhone ? "bottom" : "right"}
            date={seance.date}
            time={seance.time}
            duration={durationMinutes}
            patientId={seance.patientId}
            patientName={patientName}
            existingNote={seance.note}
            isSplit={seance.split !== undefined}
        >
            <button
                className={cn(
                    "absolute left-0 right-0 z-[1] mx-1 rounded-md border-l-[3px] px-2 py-1 text-left",
                    "text-xs font-medium overflow-hidden",
                    "flex flex-col gap-1 cursor-pointer",
                    "transition-[transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-lift",
                    // Sans cela, Chrome imprime sans les fonds : texte clair sur papier blanc.
                    "print:[print-color-adjust:exact]",
                    isBilanType(seance.type)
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
                        // 45 min (3rem, 40px utiles) : trois lignes serrées ; à partir d'1 h, espacées.
                        heightInRems >= 4
                            ? "flex-col gap-1"
                            : heightInRems >= 3
                                ? "flex-col gap-0.5 leading-none"
                                : "h-full items-center justify-between",
                    )}>
                        <div className="min-w-0 truncate">
                            {patientName ?? "Patient introuvable"}
                        </div>
                        <div className="font-mono text-[11px] opacity-90">
                            {seance.time}–{endTime}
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