"use client"

import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Temporal } from "@js-temporal/polyfill"
import { ChevronLeft, ChevronRight } from "lucide-react";
import { capitalize } from "@/lib/utils";
import Day from "./day";
import { useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";

export type AgendaSeance = FunctionReturnType<typeof api.agenda.week>[number];

export interface weekCalendarProps {
    date: Temporal.PlainDate;
    isInMonth: boolean;
}

const Agenda = () => {
    const searchParams = useSearchParams();
    const dateParam = searchParams.get('date');

    const [startOfWeek, setStartOfWeek] = useState(() => {
        if (dateParam) {
            const selectedDate = Temporal.PlainDate.from(dateParam);
            return selectedDate.subtract({ days: selectedDate.dayOfWeek - 1 });
        }
        return Temporal.Now.plainDateISO().subtract({ days: Temporal.Now.plainDateISO().dayOfWeek - 1 });
    });

    useEffect(() => {
        if (dateParam) {
            const selectedDate = Temporal.PlainDate.from(dateParam);
            setStartOfWeek(selectedDate.subtract({ days: selectedDate.dayOfWeek - 1 }));
        }
    }, [dateParam]);

    const [weekCalendar, setWeekCalendar] = useState<weekCalendarProps[]>([]);


    useEffect(() => {
        const calendar = new Array(7)
            .fill({})
            .map((_, index) => {
                const date = startOfWeek.add({ days: index });
                return {
                    isInMonth: date.month === startOfWeek.month,
                    date,
                };
            });

        setWeekCalendar(calendar)
    }, [startOfWeek])

    // Une seule query pour toute la semaine affichée (lundi -> dimanche).
    const weekSeances = useQuery(api.agenda.week, {
        from: startOfWeek.toString(),
        to: startOfWeek.add({ days: 6 }).toString(),
    });

    const next = () => {
        setStartOfWeek(prev => prev.add({ days: 7 }));
    };

    const previous = () => {
        setStartOfWeek(prev => prev.subtract({ days: 7 }));
    };

    const goToToday = () => {
        setStartOfWeek(Temporal.Now.plainDateISO().subtract({ days: Temporal.Now.plainDateISO().dayOfWeek - 1 }));
    };

    const formatWeekHeader = () => {
        const endOfWeek = startOfWeek.add({ days: 6 });
        if (startOfWeek.month === endOfWeek.month) {
            return startOfWeek.toLocaleString("fr", { month: "long", year: "numeric"});
        }
        return `${startOfWeek.toLocaleString("fr", { month: "long" })} - ${endOfWeek.toLocaleString("fr", { month: "long", year: "numeric"})}`;
    };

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
                <div className="grid grid-cols-[auto_repeat(7,1fr)] border-b">
                    <div className="w-16"></div>
                    {weekCalendar.map((day, index) => {
                        const isToday = Temporal.PlainDate.compare(day.date, Temporal.Now.plainDateISO()) === 0;
                        return (
                            <div className="flex items-baseline gap-2 border-l px-3 py-3" key={index}>
                                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                    {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"][index]}
                                </span>
                                <span className={isToday
                                    ? "inline-flex size-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular"
                                    : "text-sm font-semibold tabular"}>
                                    {day.date.day}
                                </span>
                            </div>
                        );
                    })}
                </div>
                <div className="flex-1 overflow-y-auto relative">
                    <div className="grid grid-cols-[auto_repeat(7,1fr)] h-full">
                        <div className="w-16 pr-3 text-right flex flex-col h-full">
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
                                seances={weekSeances?.filter((seance) => seance.date === day.date.toString())}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Agenda;