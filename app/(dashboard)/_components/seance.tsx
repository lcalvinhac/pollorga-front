import { cn, minutesToTime, timeToMinutes } from "@/lib/utils";
import { isBilanType } from "@/lib/seance";
import { SeanceActions } from "./seance-actions";
import type { AgendaSeance } from "./agenda";

type SeanceProps = Pick<AgendaSeance, "_id" | "patientId" | "date" | "time" | "duration" | "type" | "patient" | "note"
    | "split">;

/**
 * `isPhone` : la colonne du jour prend toute la largeur, il n'y a de place ni à droite ni à gauche :
 * le menu s'ouvre alors sous la séance (Radix le retourne au-dessus en bas de l'écran).
 */
const Seance = ({ seance, isPhone = false }: { seance: SeanceProps; isPhone?: boolean }) => {
    const { patient } = seance;
    const patientName = patient ? `${patient.firstName} ${patient.lastName}` : null;
    const startMinutes = timeToMinutes(seance.time) - timeToMinutes("08:00");
    const durationMinutes = seance.duration;
    const heightInRems = (durationMinutes / 15) * 1;
    const topInRems = (startMinutes / 15) * 1;
    const endTime = minutesToTime(timeToMinutes(seance.time) + durationMinutes);
    const displayName = patientName ?? "Patient introuvable";
    const isShort = heightInRems < 3;

    return (
        <SeanceActions
            id={seance._id}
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
                    isShort && "py-0",
                    "transition-[transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-lift",
                    // Sans cela, Chrome imprime sans les fonds : texte clair sur papier blanc.
                    "print:[print-color-adjust:exact]",
                    isBilanType(seance.type)
                        ? "border-l-brand bg-brand text-primary-foreground"
                        : "border-l-gold bg-primary text-primary-foreground",
                )}
                style={{
                    top: `${topInRems}rem`,
                    height: `${heightInRems}rem`,
                }}
                aria-label={`${displayName}, de ${seance.time} à ${endTime}, ${seance.type}`}
                onClick={(e) => e.preventDefault()}
                >
                    {isShort ? (
                        // 15 et 30 min (moins de 3rem) : une seule ligne, nom puis heure de début.
                        <div className="flex h-full min-w-0 items-center gap-1.5">
                            <span className="min-w-0 truncate">{displayName}</span>
                            <span className="shrink-0 font-mono opacity-90">{seance.time}</span>
                        </div>
                    ) : (
                        <div className={cn(
                            "flex flex-col",
                            // 45 min (3rem, 40px utiles) : trois lignes serrées ; à partir d'1 h, espacées.
                            heightInRems >= 4 ? "gap-1" : "gap-0.5 leading-none",
                        )}>
                            <div className="min-w-0 truncate">{displayName}</div>
                            <div className="font-mono opacity-90">
                                {seance.time}–{endTime}
                            </div>
                            <div className="truncate">{seance.type}</div>
                        </div>
                    )}
            </button>
        </SeanceActions>
    )
};

export default Seance;