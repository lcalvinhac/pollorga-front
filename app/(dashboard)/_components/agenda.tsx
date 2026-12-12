"use client"

import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { addDays, isSameDay, startOfISOWeek } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { capitalize, cn, formatDate, parseLocalDate } from "@/lib/utils";
import Day from "./day";
import { useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type AgendaSeance = FunctionReturnType<typeof api.agenda.week>[number];

export interface AgendaDay {
    date: Date;
    /** Même date au format YYYY-MM-DD (heure locale), comme `seance.date`. */
    iso: string;
}

/** Colonnes partagées par l'en-tête et la grille : gouttière des heures puis 7 jours de même largeur. */
const GRID_COLUMNS = "grid grid-cols-[4rem_repeat(7,minmax(0,1fr))]";

/** Lundi de la semaine de `date`, ou de la semaine courante si `date` est absente ou invalide. */
const mondayOf = (date?: string | null): Date => {
    const parsed = date ? parseLocalDate(date) : new Date();
    const day = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    return startOfISOWeek(day);
};

const Agenda = () => {
    const searchParams = useSearchParams();
    const dateParam = searchParams.get('date');

    const [startOfWeek, setStartOfWeek] = useState(() => mondayOf(dateParam));

    useEffect(() => {
        if (dateParam) {
            setStartOfWeek(mondayOf(dateParam));
        }
    }, [dateParam]);

    const weekCalendar = useMemo<AgendaDay[]>(
        () => Array.from({ length: 7 }, (_, index) => {
            const date = addDays(startOfWeek, index);
            return { date, iso: formatDate(date) };
        }),
        [startOfWeek]
    );

    // Une seule query pour toute la semaine affichée (lundi -> dimanche).
    const weekSeances = useQuery(api.agenda.week, {
        from: formatDate(startOfWeek),
        to: formatDate(addDays(startOfWeek, 6)),
    });

    const next = () => {
        setStartOfWeek(prev => addDays(prev, 7));
    };

    const previous = () => {
        setStartOfWeek(prev => addDays(prev, -7));
    };

    const goToToday = () => {
        setStartOfWeek(mondayOf());
    };

    const formatWeekHeader = () => {
        const endOfWeek = addDays(startOfWeek, 6);
        if (startOfWeek.getMonth() === endOfWeek.getMonth()) {
            return startOfWeek.toLocaleString("fr", { month: "long", year: "numeric"});
        }
        return `${startOfWeek.toLocaleString("fr", { month: "long" })} - ${endOfWeek.toLocaleString("fr", { month: "long", year: "numeric"})}`;
    };

    const today = new Date();

    return (
        <div className="flex h-full min-h-0 flex-col gap-6">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">
                    {capitalize(formatWeekHeader())}
                </h1>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={goToToday}>
                        Aujourd&apos;hui
                    </Button>
                    <div className="flex items-center rounded-md border border-input bg-card">
                        <Button variant="ghost" size="icon" onClick={previous} aria-label="Semaine précédente" className="rounded-r-none">
                            <ChevronLeft />
                        </Button>
                        <span className="h-6 w-px bg-border" />
                        <Button variant="ghost" size="icon" onClick={next} aria-label="Semaine suivante" className="rounded-l-none">
                            <ChevronRight />
                        </Button>
                    </div>
                </div>
            </header>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-card shadow-card">
                <div className="relative flex flex-1 flex-col overflow-y-auto">
                    <div className={cn(GRID_COLUMNS, "sticky top-0 z-10 border-b bg-card")}>
                        <div></div>
                        {weekCalendar.map((day, index) => {
                            const isToday = isSameDay(day.date, today);
                            return (
                                <div className="flex items-baseline gap-2 border-l px-3 py-3" key={index}>
                                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"][index]}
                                    </span>
                                    <span className={isToday
                                        ? "inline-flex size-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular"
                                        : "text-sm font-semibold tabular"}>
                                        {day.date.getDate()}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    {/* Marge haute sur chaque colonne (et non sur le conteneur qui défile) :
                        le libellé 08:00 reste visible, l'en-tête collant reste en haut
                        et les bordures des jours vont jusqu'à l'en-tête.
                        flex-1 : sur un grand écran, les colonnes descendent jusqu'en bas. */}
                    <div className={cn(GRID_COLUMNS, "flex-1 *:pt-2")}>
                        <div className="flex flex-col pr-3 text-right">
                            {Array.from({ length: 13 }, (_, i) => i + 8).map((hour) => (
                                <div key={hour} className="h-16 relative">
                                    <span className="absolute -top-2 right-0 font-mono text-[11px] text-muted-foreground">
                                        {String(hour).padStart(2, "0")}:00
                                    </span>
                                </div>
                            ))}
                        </div>
                        {weekCalendar.map((day, index) => (
                            <Day
                                key={index}
                                day={day}
                                seances={weekSeances?.filter((seance) => seance.date === day.iso)}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Agenda;