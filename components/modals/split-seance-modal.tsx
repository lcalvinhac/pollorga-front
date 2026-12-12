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
import { durationToMinutes } from "@/lib/utils";

const SPLIT_DURATIONS = ["15", "30", "45"];

interface SplitSeanceModalProps {
  children: React.ReactNode;
  header: string;
  onConfirm: (newDate: string, newTime: string, newDuration: string) => void;
  seanceId: Id<"seances">;
  originalDuration: string;
  disabled?: boolean;
}

export const SplitSeanceModal = ({
  children,
  header,
  onConfirm,
  seanceId,
  originalDuration,
  disabled
}: SplitSeanceModalProps) => {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState<string | undefined>();
  const [time, setTime] = useState<string | undefined>();
  const [duration, setDuration] = useState("");

  // Le serveur exige une durée reportée strictement inférieure à celle de la séance.
  const splitOptions = SPLIT_DURATIONS.filter(
    (minutes) => durationToMinutes(minutes) < durationToMinutes(originalDuration),
  );

  // Vérifie la partie reportée contre les autres séances et contre la séance d'origine raccourcie.
  const timeSlot = useTimeSlotCheck({ enabled: open, date, time, duration, splitFromId: seanceId });

  const handleOpenChange = (next: boolean) => {
    // À chaque ouverture, repartir d'un formulaire vide.
    if (next) {
      setDate(undefined);
      setTime(undefined);
      setDuration("");
    }
    setOpen(next);
  };

  const handleConfirm = () => {
    if (date && time && duration) onConfirm(date, time, duration);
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
          <div className="space-y-2">
            <Label className="text-xs font-normal">Durée à reporter</Label>
            <Select onValueChange={setDuration} value={duration}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner la durée à reporter" />
              </SelectTrigger>
              <SelectContent>
                {splitOptions.map((minutes) => (
                  <SelectItem key={minutes} value={minutes}>{minutes}min</SelectItem>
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
