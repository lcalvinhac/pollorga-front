import { cn } from "@/lib/utils"
import { weekCalendarProps } from "./agenda"
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import Seance from "./seance";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import SeanceModal from "@/components/modals/seance-create-modal";
import { Button } from "@/components/ui/button";
import { CalendarPlus } from "lucide-react";
import { useSeanceModal } from "@/store/use-seance-modal";
import { Temporal } from "@js-temporal/polyfill";
import { SeanceProps } from "@/types/seance";

interface DayProps {
    day: weekCalendarProps;
}


// Update date formatting utility
const formatDateForQuery = (plainDate: Temporal.PlainDate): string => {
    return `${plainDate.year}-${String(plainDate.month).padStart(2, '0')}-${String(plainDate.day).padStart(2, '0')}`;
};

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
                        "h-4 border-b border-border/10 hover:bg-backgroundLight transition-colors cursor-pointer",
                        minute === 0 && "border-t border-t-border/30",
                        minute === 45 && "border-b-border/30"
                    )}
                />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-white rounded-lg shadow-lg p-2 min-w-[160px] z-50">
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
        <div className="border-l border-r border-border/30">
            {[0, 15, 30, 45].map((minute) => (
                <TimeSlot key={minute} hour={hour} minute={minute} day={day} />
            ))}
        </div>
    )
}

const Day = ({
    day
}: DayProps) => {
    const seances = useQuery(api.seance.get_by_date, {
        date: formatDateForQuery(day.date)
    });
    const hours = Array.from({ length: 13 }, (_, i) => i + 8);

    return (
        <div className="border-r border-border/50 last:border-r-0 bg-white relative">
            <div className="divide-y divide-input/30 relative">
                {hours.map((hour) => (
                    <Hour key={hour} hour={hour} day={day} />
                ))}
                {seances?.map((seance) => (
                    <Seance key={seance._id} seance={seance as SeanceProps} />
                ))}
            </div>
        </div>
    )
}

export default Day