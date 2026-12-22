import { cn, minutesToTime, timeToMinutes } from "@/lib/utils";
import { useSeanceCategory } from "@/hooks/use-seance-category";
import { SeanceActions, type ProposeSlotHandler } from "./seance-actions";
import { Badge } from "@/components/ui/badge";
import type { AgendaSeance } from "./agenda";
import { MISSED_SEANCE_LABEL } from "@/lib/billing";

type SeanceProps = Pick<AgendaSeance, "_id" | "patientId" | "date" | "time" | "duration" | "type" | "patient" | "note"
    | "split" | "attendance">;

/**
 * `isPhone` : la colonne du jour prend toute la largeur, il n'y a de place ni à droite ni à gauche :
 * le menu s'ouvre alors sous la séance (Radix le retourne au-dessus en bas de l'écran).
 */
const Seance = ({ seance, isPhone = false, onProposeSlot }: {
    seance: SeanceProps;
    isPhone?: boolean;
    onProposeSlot: ProposeSlotHandler;
}) => {
    const { patient } = seance;
    // Étape F2.4 : la couleur vient de la catégorie du tarif (bilan en bleu, suivi en marine,
    // comme la pastille des listes ; le liseré or distingue le suivi dans l'agenda).
    const isBilan = useSeanceCategory()(seance.type) === "bilan";
    const patientName = patient ? `${patient.firstName} ${patient.lastName}` : null;
    const startMinutes = timeToMinutes(seance.time) - timeToMinutes("08:00");
    const durationMinutes = seance.duration;
    const heightInRems = (durationMinutes / 15) * 1;
    const topInRems = (startMinutes / 15) * 1;
    const endTime = minutesToTime(timeToMinutes(seance.time) + durationMinutes);
    const displayName = patientName ?? "Patient introuvable";
    const isShort = heightInRems < 3;
    // Étape F1.2 : une séance annulée reste visible, barrée et atténuée ; elle libère son créneau,
    // donc elle laisse un tiers de la colonne cliquable et passe sous une séance posée au même endroit.
    const isCancelled = seance.attendance === "cancelled";
    const isMissed = seance.attendance === "missed";
    const statusLabel = isCancelled ? ", annulée" : isMissed ? `, ${MISSED_SEANCE_LABEL.toLowerCase()}` : "";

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
            attendance={seance.attendance}
            onProposeSlot={onProposeSlot}
        >
            <button
                className={cn(
                    "absolute right-0 mx-1 rounded-md border-l-[3px] px-2 py-1 text-left",
                    isCancelled ? "left-1/3 z-0" : "left-0 z-[1]",
                    "text-xs font-medium overflow-hidden",
                    "flex flex-col gap-1 cursor-pointer",
                    isShort && "py-0",
                    "transition-[transform,box-shadow] duration-150 hover:-translate-y-px hover:shadow-lift",
                    // Sans cela, Chrome imprime sans les fonds : texte clair sur papier blanc.
                    "print:[print-color-adjust:exact]",
                    isBilan ? "border-l-brand" : "border-l-gold",
                    isCancelled
                        ? "bg-muted text-foreground/80 line-through"
                        : isBilan
                            ? "bg-brand text-primary-foreground"
                            : "bg-primary text-primary-foreground",
                )}
                style={{
                    top: `${topInRems}rem`,
                    height: `${heightInRems}rem`,
                }}
                aria-label={`${displayName}, de ${seance.time} à ${endTime}, ${seance.type}${statusLabel}`}
                onClick={(e) => e.preventDefault()}
                >
                    {isShort ? (
                        // 15 et 30 min (moins de 3rem) : une seule ligne, nom puis heure de début.
                        <div className="flex h-full min-w-0 items-center gap-1.5">
                            <span className="min-w-0 truncate">{displayName}</span>
                            <span className="shrink-0 font-mono opacity-90">{seance.time}</span>
                            {isMissed && (
                                // Une seule ligne : badge court, le libellé complet est dans aria-label.
                                <Badge variant="danger" className="ml-auto shrink-0 px-1.5 py-0" aria-hidden="true">Absence</Badge>
                            )}
                        </div>
                    ) : (
                        // Même interligne à toutes les durées, contenu calé en haut : 45 min (3rem, 40px utiles)
                        // n'a de place que pour trois lignes serrées, 1 h et 1 h 30 reprennent le même rythme.
                        <div className="flex flex-col justify-start gap-0.5 leading-none">
                            <div className="min-w-0 truncate">{displayName}</div>
                            <div className="font-mono opacity-90">
                                {seance.time}–{endTime}
                            </div>
                            <div className="flex min-w-0 items-center gap-1.5">
                                <span className="min-w-0 truncate">{seance.type}</span>
                                {isMissed && heightInRems < 4 && (
                                    <Badge variant="danger" className="ml-auto shrink-0 px-1.5 py-0" aria-hidden="true">Absence</Badge>
                                )}
                            </div>
                            {isMissed && heightInRems >= 4 && (
                                <Badge variant="danger" className="self-start" aria-hidden="true">{MISSED_SEANCE_LABEL}</Badge>
                            )}
                        </div>
                    )}
            </button>
        </SeanceActions>
    )
};

export default Seance;