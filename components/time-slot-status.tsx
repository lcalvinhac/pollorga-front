import type { TimeSlotState } from "@/hooks/use-time-slot-check";
import { slotWarningMessage } from "@/convex/lib/unavailability";

interface TimeSlotStatusProps {
  timeSlot: TimeSlotState;
}

/**
 * Message de disponibilité du créneau (conflit, vérification en cours, erreur), puis l'avertissement
 * de fermeture ou d'horaires (étape F4.2), qui ne bloque pas l'enregistrement. Rien si libre et
 * sans avertissement.
 */
export const TimeSlotStatus = ({ timeSlot }: TimeSlotStatusProps) => {
  const warning = timeSlot.status === "free"
    ? timeSlot.warning
    : timeSlot.status === "conflict"
      ? timeSlot.conflict.warning
      : undefined;
  if (timeSlot.status === "free" && !warning) return null;

  return (
    <div className="flex flex-col gap-2 text-center text-sm" role="status">
      {timeSlot.status === "conflict" && (
        <div className="text-destructive">
          Le créneau sélectionné n&apos;est pas disponible
          <br />
          <span className="text-xs font-bold">
            [{timeSlot.conflict.startTime}-{timeSlot.conflict.endTime}] - {timeSlot.conflict.patientName}
          </span>
        </div>
      )}
      {timeSlot.status === "checking" && (
        <div className="text-muted-foreground">Vérification…</div>
      )}
      {timeSlot.status === "error" && (
        <div className="text-destructive">Impossible de vérifier la disponibilité du créneau, réessayez.</div>
      )}
      {warning && (
        <div className="rounded-md bg-gold-soft px-3 py-2 text-foreground">{slotWarningMessage(warning)}</div>
      )}
    </div>
  );
};
