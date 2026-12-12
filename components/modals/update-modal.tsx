"use client"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogCancel,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogHeader,
  AlertDialogAction
} from "@/components/ui/alert-dialog"
import { useState } from "react"
import type { Id } from "@/convex/_generated/dataModel";
import { useTimeSlotCheck } from "@/hooks/use-time-slot-check";
import { SeanceSlotFields } from "../seance-slot-fields";
import { TimeSlotStatus } from "../time-slot-status";

interface UpdateModalProps {
  children: React.ReactNode;
  onConfirm: (date: string, time: string) => void;
  disabled?: boolean;
  header: string;
  seanceId: Id<"seances">;
  currentDate: string;
  currentTime: string;
  /** Durée de la séance en minutes. */
  duration: number;
}

export const UpdateModal = ({
  children,
  onConfirm,
  disabled,
  header,
  seanceId,
  currentDate,
  currentTime,
  duration,
}: UpdateModalProps) => {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<string | undefined>(currentDate);
  const [time, setTime] = useState<string | undefined>(currentTime);

  // La séance déplacée ne compte pas comme un conflit avec son nouveau créneau.
  const timeSlot = useTimeSlotCheck({ enabled: open, date, time, duration, excludeId: seanceId });

  const handleOpenChange = (next: boolean) => {
    // À chaque ouverture, repartir du créneau actuel de la séance.
    if (next) {
      setDate(currentDate);
      setTime(currentTime);
    }
    setOpen(next);
  };

  const handleConfirm = () => {
    if (date && time) onConfirm(date, time);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{header}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <SeanceSlotFields
            date={date}
            time={time}
            onDateChange={setDate}
            onTimeChange={setTime}
            dateLabel="Nouvelle date"
            timeLabel="Nouvelle heure"
            className="grid-cols-1 gap-4"
          />
          <TimeSlotStatus timeSlot={timeSlot} />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction
            disabled={disabled || !date || !time || timeSlot.status === "conflict"}
            onClick={handleConfirm}
          >
            Modifier
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
