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
import { Input } from "@/components/ui/input"
import { useState } from "react"
import TimePicker from "../time-picker";

interface UpdateModalProps {
  children: React.ReactNode;
  onConfirm: (date: string, time: string) => void;
  disabled?: boolean;
  header: string;
  currentDate: string;
  currentTime: string;
}

export const UpdateModal = ({
  children,
  onConfirm,
  disabled,
  header,
  currentDate,
  currentTime,
}: UpdateModalProps) => {
  const [date, setDate] = useState(currentDate);
  const [time, setTime] = useState(currentTime);

  const handleConfirm = () => {
    onConfirm(date, time);
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{header}</AlertDialogTitle>
          <div className="flex flex-col gap-4 py-4">
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <TimePicker selectedTime={time} onTimeChange={setTime} />

          </div>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction disabled={disabled} onClick={handleConfirm}>
            Modifier
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
