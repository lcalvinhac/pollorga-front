"use client"

import { Input } from "@/components/ui/input"
import React, { useState } from "react"
import TimePicker from "../time-picker"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select"
import { Label } from "../ui/label"
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog"
import { AlertDialogHeader, AlertDialogFooter } from "../ui/alert-dialog"

interface SplitSeanceModalProps {
  children: React.ReactNode;
  header: string;
  onConfirm: (newDate: string, newTime: string, newDuration: string) => void;
  originalDuration: string;
  disabled?: boolean;
}

export const SplitSeanceModal = ({
  children,
  header,
  onConfirm,
  originalDuration,
  disabled
}: SplitSeanceModalProps) => {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState("");

  const handleConfirm = () => {
    onConfirm(date, time, duration);
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
          {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{header}</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <div className="space-y-2">
            <Label>Nouvelle date</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Nouvelle heure</Label>
            <TimePicker selectedTime={time} onTimeChange={setTime} />
          </div>
          <div className="space-y-2">
            <Label>Durée à reporter</Label>
            <Select onValueChange={setDuration} value={duration}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner la durée à reporter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15">15min</SelectItem>
                <SelectItem value="30">30min</SelectItem>
                {parseInt(originalDuration) >= 45 && (
                  <SelectItem value="45">45min</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction disabled={disabled} onClick={handleConfirm}>
            Confirmer
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
