"use client"

import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Temporal } from "@js-temporal/polyfill"
import { ChevronLeft, ChevronRight } from "lucide-react";
import Day from "./day";
import { useSearchParams } from "next/navigation";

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
        <div className="h-[calc(100vh-2rem)] flex flex-col">
            <div className="flex items-center mb-4 gap-4">
                <Button variant={"link"} className="text-sm w-[120px]" onClick={previous}>
                    <ChevronLeft size={14}/>
                    Précédent
                </Button>
                <h2 className="text-lg text-center font-semibold min-w-40">
                    {formatWeekHeader()}
                </h2>
                <Button variant={"link"} className="w-[120px]" onClick={next}>
                    Suivant
                    <ChevronRight size={14} />
                </Button>
                <Button variant={"default"} onClick={goToToday} className="w-[120px]">
                    Aujourd&apos;hui
                </Button>
            </div>
            <div className="rounded-xl flex-1 flex flex-col min-h-0 bg-white py-2">
                <div className="grid grid-cols-[auto_repeat(7,1fr)]">
                    <div className="w-20 h-10"></div>
                    {["LUN.", "MAR.", "MER.", "JEU.", "VEN.", "SAM.", "DIM."].map((name, index) => (
                        <div className="text-xs text-slate-400 font-semibold py-2 pl-2" key={index}>{name}</div>
                    ))}
                    <div className="w-20"></div>
                    {weekCalendar.map((day, index) => (
                        <div className="text-sm font-semibold pl-2" key={index}>
                            {day.date.day}
                        </div>
                    ))}
                </div>
                <div className="flex-1 overflow-y-auto relative">
                    <div className="grid grid-cols-[auto_repeat(7,1fr)] h-full">
                        <div className="w-20 border-r pr-4 text-right flex flex-col justify-around h-full">
                            {Array.from({ length: 13 }, (_, i) => i + 8).map((hour) => (
                                <div key={hour} className="h-16 relative">
                                    <span className="text-sm font-medium text-slate-500 absolute top-[-0.5rem] right-1">
                                        {hour}:00
                                    </span>
                                </div>
                            ))}
                        </div>
                        {weekCalendar.map((day, index) => (
                            <Day
                                key={index}
                                day={day}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Agenda;