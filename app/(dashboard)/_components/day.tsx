import { cn } from "@/lib/utils"
import type { AgendaSeance, weekCalendarProps } from "./agenda"
import Seance from "./seance";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import SeanceModal from "@/components/modals/seance-create-modal";
import { Button } from "@/components/ui/button";
import { CalendarPlus } from "lucide-react";
import { useSeanceModal } from "@/store/use-seance-modal";
import type { Temporal } from "@js-temporal/polyfill";

interface DayProps {
    day: weekCalendarProps;
    seances: AgendaSeance[] | undefined;
}


const TimeSlot = ({ hour, minute, day }: { hour: number, minute: number, day: weekCalendarProps }) => {
    const { onOpen } = useSeanceModal();

    const formatTime = (hour: number, minute: number): string => {
        return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    };

    // Format the date as YYYY-MM-DD
    const formatDefaultDate = (date: Temporal.PlainDate): string => {
        return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <div
                    className={cn(
                        "h-4 cursor-pointer transition-colors hover:bg-brand-soft",
                        minute === 0 && "border-t border-t-border",
                        minute === 30 && "border-t border-dashed border-t-border/60"
                    )}
                />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="z-50 min-w-[180px] rounded-lg bg-card p-1 shadow-lift">
                <SeanceModal
                    header="Ajouter une séance ?"
                    description="Choisissez d'ajouter une séance de suivi ou un bilan pour le patient"
                    defaultDate={formatDefaultDate(day.date)}
                    defaultTime={formatTime(hour, minute)}
                >
                    <Button onClick={() => onOpen()} variant={"ghost"} className="text-sm justify-start font-normal w-full p-3 cursor-pointer">
                        <CalendarPlus className="h-4 w-4 mr-2" />
                        Ajouter une séance
                    </Button>
                </SeanceModal>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

const Hour = ({ hour, day }: { hour: number, day: weekCalendarProps }) => {
    return (
        <div>
            {[0, 15, 30, 45].map((minute) => (
                <TimeSlot key={minute} hour={hour} minute={minute} day={day} />
            ))}
        </div>
    )
}

const Day = ({
    day,
    seances,
}: DayProps) => {
    const hours = Array.from({ length: 13 }, (_, i) => i + 8);

    return (
        <div className="relative border-l bg-card">
            <div className="relative">
                {hours.map((hour) => (
                    <Hour key={hour} hour={hour} day={day} />
                ))}
                {seances?.map((seance) => (
                    <Seance key={seance._id} seance={seance} />
                ))}
            </div>
        </div>
    )
}

export default Day