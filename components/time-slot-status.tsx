import type { TimeSlotState } from "@/hooks/use-time-slot-check";

interface TimeSlotStatusProps {
  timeSlot: TimeSlotState;
}

/** Message de disponibilité du créneau (conflit, vérification en cours, erreur). Rien si libre. */
export const TimeSlotStatus = ({ timeSlot }: TimeSlotStatusProps) => {
  if (timeSlot.status === "free") return null;

  return (
    <div className="text-center text-sm text-destructive">
      {timeSlot.status === "conflict" && (
        <div>
          Le créneau sélectionné n&apos;est pas disponible
          <br />
          <span className="text-xs font-bold">
            [{timeSlot.conflict.startTime}-{timeSlot.conflict.endTime}] - {timeSlot.conflict.patientName}
          </span>
        </div>
      )}
      {timeSlot.status === "checking" && (
        <div className="text-muted-foreground">Vérification...</div>
      )}
      {timeSlot.status === "error" && (
        <div>Impossible de vérifier la disponibilité du créneau, réessayez.</div>
      )}
    </div>
  );
};
