import { cn, timeToMinutes } from "@/lib/utils"
import type { AgendaDay, AgendaSeance } from "./agenda"
import Seance from "./seance";
import type { ProposeSlotHandler } from "./seance-actions";

/**
 * Ouvre le modal de création de séance sur ce créneau (date "YYYY-MM-DD", heure "HH:MM").
 * `trigger` est le bouton du créneau, qui reprend le focus à la fermeture du modal.
 */
export type SlotSelectHandler = (date: string, time: string, trigger: HTMLElement) => void;

interface DayProps {
    day: AgendaDay;
    seances: AgendaSeance[] | undefined;
    onSlotSelect: SlotSelectHandler;
    /** « Proposer ce créneau » à un patient en attente, après une annulation (étape F4.3). */
    onProposeSlot: ProposeSlotHandler;
    /** Vue d'un jour sur téléphone : créneaux d'une demi-heure, et menu des séances placé en dessous. */
    isPhone?: boolean;
    /** Fermeture du cabinet ce jour-là (étape F4.2) : toute la colonne est ombrée. */
    closure?: { label: string };
    /**
     * Horaires d'ouverture du jour (étape F4.2) : ce qui est en dehors est ombré. `null` : jour
     * fermé d'après les horaires ; `undefined` : pas d'horaires définis, rien n'est ombré.
     */
    openingHours?: { start: string; end: string } | null;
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

/** Bornes de la grille, en minutes depuis minuit : 08:00 à 21:00 (13 heures de 4 quarts). */
const GRID_START = 8 * 60;
const GRID_END = 21 * 60;

/**
 * Plage ombrée [start, end[ (minutes depuis minuit), à l'échelle de la grille : 1rem par quart
 * d'heure, comme `seance.tsx` (ne pas changer cette échelle). Sous les séances, sans capter le
 * clic : le créneau reste cliquable, une séance peut être posée malgré tout (avertissement).
 */
const Shade = ({ start, end }: { start: number; end: number }) => {
    const from = Math.max(start, GRID_START);
    const to = Math.min(end, GRID_END);
    if (to <= from) return null;
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bg-muted/70 print:[print-color-adjust:exact]"
            style={{ top: `${(from - GRID_START) / 15}rem`, height: `${(to - from) / 15}rem` }}
        />
    );
};

const Day = ({
    day,
    seances,
    onSlotSelect,
    onProposeSlot,
    isPhone = false,
    closure,
    openingHours,
}: DayProps) => {
    const hours = Array.from({ length: 13 }, (_, i) => i + 8);
    // "lundi 14 décembre", repris dans le nom accessible de chaque créneau.
    // Un jour de fermeture est annoncé dans ce nom : l'ombrage n'est que visuel.
    const date = day.date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const dayLabel = closure ? `${date} (cabinet fermé, ${closure.label})` : date;

    return (
        <div className="relative border-l bg-card">
            <div className="relative">
                {hours.map((hour) => (
                    <Hour key={hour} hour={hour} day={day} dayLabel={dayLabel} isPhone={isPhone} onSlotSelect={onSlotSelect} />
                ))}
                {closure || openingHours === null ? (
                    <Shade start={GRID_START} end={GRID_END} />
                ) : openingHours ? (
                    <>
                        <Shade start={GRID_START} end={timeToMinutes(openingHours.start)} />
                        <Shade start={timeToMinutes(openingHours.end)} end={GRID_END} />
                    </>
                ) : null}
                {closure && (
                    <p className="pointer-events-none absolute inset-x-0 top-0 truncate px-2 py-1 text-[11px] font-medium text-muted-foreground">
                        Fermé · {closure.label}
                    </p>
                )}
                {seances?.map((seance) => (
                    <Seance key={seance._id} seance={seance} isPhone={isPhone} onProposeSlot={onProposeSlot} />
                ))}
            </div>
        </div>
    )
}

export default Day
