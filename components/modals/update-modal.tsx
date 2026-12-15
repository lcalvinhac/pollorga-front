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
  /** Déclencheur de la modale. À omettre quand l'ouverture est pilotée par `open`. */
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Élément qui reprend le focus à la fermeture, quand il n'y a pas de déclencheur. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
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
  open: controlledOpen,
  onOpenChange,
  returnFocusRef,
  onConfirm,
  disabled,
  header,
  seanceId,
  currentDate,
  currentTime,
  duration,
}: UpdateModalProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const [wasOpen, setWasOpen] = useState(open);
  const [date, setDate] = useState<string | undefined>(currentDate);
  const [time, setTime] = useState<string | undefined>(currentTime);

  // La séance déplacée ne compte pas comme un conflit avec son nouveau créneau.
  const timeSlot = useTimeSlotCheck({ enabled: open, date, time, duration, excludeId: seanceId });

  // À chaque ouverture, repartir du créneau actuel de la séance.
  // Fait au rendu : Radix n'appelle pas `onOpenChange` quand le parent passe `open` à true.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDate(currentDate);
      setTime(currentTime);
    }
  }

  const handleOpenChange = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const handleConfirm = () => {
    if (date && time) onConfirm(date, time);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      {children && (
        <AlertDialogTrigger asChild>
          {children}
        </AlertDialogTrigger>
      )}
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef?.current) return;
          event.preventDefault();
          returnFocusRef.current.focus();
        }}
      >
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
