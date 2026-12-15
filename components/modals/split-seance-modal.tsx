"use client"

import React, { useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { Label } from "../ui/label"
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogCancel,
  AlertDialogAction,
  AlertDialogHeader,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog"
import type { Id } from "@/convex/_generated/dataModel";
import { useTimeSlotCheck } from "@/hooks/use-time-slot-check";
import { SeanceSlotFields } from "../seance-slot-fields";
import { TimeSlotStatus } from "../time-slot-status";

const SPLIT_DURATIONS = [15, 30, 45];

interface SplitSeanceModalProps {
  /** Déclencheur de la modale. À omettre quand l'ouverture est pilotée par `open`. */
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Élément qui reprend le focus à la fermeture, quand il n'y a pas de déclencheur. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  header: string;
  onConfirm: (newDate: string, newTime: string, newDuration: number) => void;
  seanceId: Id<"seances">;
  /** Durée de la séance en minutes. */
  originalDuration: number;
  disabled?: boolean;
}

export const SplitSeanceModal = ({
  children,
  open: controlledOpen,
  onOpenChange,
  returnFocusRef,
  header,
  onConfirm,
  seanceId,
  originalDuration,
  disabled
}: SplitSeanceModalProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const [wasOpen, setWasOpen] = useState(open);
  const [date, setDate] = useState<string | undefined>();
  const [time, setTime] = useState<string | undefined>();
  const [duration, setDuration] = useState<number | null>(null);

  // Le serveur exige une durée reportée strictement inférieure à celle de la séance.
  const splitOptions = SPLIT_DURATIONS.filter(
    (minutes) => minutes < originalDuration,
  );

  // Vérifie la partie reportée contre les autres séances et contre la séance d'origine raccourcie.
  const timeSlot = useTimeSlotCheck({ enabled: open, date, time, duration, splitFromId: seanceId });

  // À chaque ouverture, repartir d'un formulaire vide.
  // Fait au rendu : Radix n'appelle pas `onOpenChange` quand le parent passe `open` à true.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setDate(undefined);
      setTime(undefined);
      setDuration(null);
    }
  }

  const handleOpenChange = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const handleConfirm = () => {
    if (date && time && duration) onConfirm(date, time, duration);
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
          <div className="space-y-2">
            <Label htmlFor="split-duration" className="text-xs font-normal">Durée à reporter</Label>
            <Select onValueChange={(value) => setDuration(Number(value))} value={duration?.toString() ?? ""}>
              <SelectTrigger id="split-duration">
                <SelectValue placeholder="Sélectionner la durée à reporter" />
              </SelectTrigger>
              <SelectContent>
                {splitOptions.map((minutes) => (
                  <SelectItem key={minutes} value={String(minutes)}>{minutes}min</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <TimeSlotStatus timeSlot={timeSlot} />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction
            disabled={disabled || !date || !time || !duration || timeSlot.status === "conflict"}
            onClick={handleConfirm}
          >
            Confirmer
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
