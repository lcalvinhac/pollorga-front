import { cn } from "@/lib/utils"
import type { AgendaDay, AgendaSeance } from "./agenda"
import Seance from "./seance";

/**
 * Ouvre le modal de création de séance sur ce créneau (date "YYYY-MM-DD", heure "HH:MM").
 * `trigger` est le bouton du créneau, qui reprend le focus à la fermeture du modal.
 */
export type SlotSelectHandler = (date: string, time: string, trigger: HTMLElement) => void;

interface DayProps {
    day: AgendaDay;
    seances: AgendaSeance[] | undefined;
    onSlotSelect: SlotSelectHandler;
    /** Vue d'un jour sur téléphone : créneaux d'une demi-heure, et menu des séances placé en dessous. */
    isPhone?: boolean;
}

const formatTime = (hour: number, minute: number): string =>
    `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

/**
 * Minutes des créneaux cliquables de chaque heure. L'échelle de la grille reste de 1rem par quart d'heure
 * (`seance.tsx` et `offsetOfMinutes` dans `agenda.tsx` en dépendent) : sur téléphone, deux créneaux de
 * 2rem (h-8) remplacent quatre créneaux de 1rem (h-4), pour une cible tactile plus haute. Les quarts
 * d'heure restent disponibles dans le sélecteur d'heure du modal.
 */
const QUARTER_MINUTES = [0, 15, 30, 45];
const HALF_HOUR_MINUTES = [0, 30];

const TimeSlot = ({ time, minute, dayLabel, isPhone, onSelect }: {
    time: string;
    minute: number;
    dayLabel: string;
    isPhone: boolean;
    onSelect: (trigger: HTMLElement) => void;
}) => (
    <button
        type="button"
        aria-label={`Ajouter une séance le ${dayLabel} à ${time}`}
        onClick={(event) => onSelect(event.currentTarget)}
        className={cn(
            isPhone ? "h-8" : "h-4",
            "block w-full cursor-pointer transition-colors hover:bg-brand-soft focus-visible:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
            minute === 0 && "border-t border-t-border",
            minute === 30 && "border-t border-dashed border-t-border/60"
        )}
    />
)

const Hour = ({ hour, day, dayLabel, isPhone, onSlotSelect }: {
    hour: number;
    day: AgendaDay;
    dayLabel: string;
    isPhone: boolean;
    onSlotSelect: SlotSelectHandler;
}) => {
    const minutes = isPhone ? HALF_HOUR_MINUTES : QUARTER_MINUTES;
    return (
        <div>
            {minutes.map((minute) => {
                const time = formatTime(hour, minute);
                return (
                    <TimeSlot
                        key={minute}
                        time={time}
                        minute={minute}
                        dayLabel={dayLabel}
                        isPhone={isPhone}
                        onSelect={(trigger) => onSlotSelect(day.iso, time, trigger)}
                    />
                );
            })}
        </div>
    )
}

const Day = ({
    day,
    seances,
    onSlotSelect,
    isPhone = false,
}: DayProps) => {
    const hours = Array.from({ length: 13 }, (_, i) => i + 8);
    // "lundi 14 décembre", repris dans le nom accessible de chaque créneau.
    const dayLabel = day.date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

    return (
        <div className="relative border-l bg-card">
            <div className="relative">
                {hours.map((hour) => (
                    <Hour key={hour} hour={hour} day={day} dayLabel={dayLabel} isPhone={isPhone} onSlotSelect={onSlotSelect} />
                ))}
                {seances?.map((seance) => (
                    <Seance key={seance._id} seance={seance} isPhone={isPhone} />
                ))}
            </div>
        </div>
    )
}

export default Day
