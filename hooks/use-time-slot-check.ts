import { useEffect, useState } from "react";
import { ConvexError } from "convex/values";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import type { SlotWarning } from "@/convex/lib/unavailability";

export type TimeSlotConflict = Extract<
  FunctionReturnType<typeof api.seance.check_time_slot>,
  { result: true }
>;

/** `warning` (étape F4.2) : fermeture ou hors horaires, affiché sans bloquer l'enregistrement. */
export type TimeSlotState =
  | { status: "free"; warning?: SlotWarning }
  | { status: "checking" }
  | { status: "conflict"; conflict: TimeSlotConflict }
  | { status: "error" };

interface TimeSlotCheckOptions {
  /** Pas de vérification quand la modale est fermée. */
  enabled: boolean;
  date?: string;
  time?: string;
  /** Durée en minutes. */
  duration?: number | null;
  /** Séance déplacée : ignorée dans la recherche de conflit. */
  excludeId?: Id<"seances">;
  /** Séance scindée : le créneau vérifié est celui de la partie reportée. */
  splitFromId?: Id<"seances">;
}

/**
 * Vérifie la disponibilité du créneau (date, heure, durée) à chaque changement,
 * via `api.seance.check_time_slot`. Les réponses obsolètes sont ignorées.
 * Tant qu'un champ manque, le créneau est considéré libre (le serveur revérifie à l'enregistrement).
 */
export const useTimeSlotCheck = ({
  enabled,
  date,
  time,
  duration,
  excludeId,
  splitFromId,
}: TimeSlotCheckOptions): TimeSlotState => {
  const [timeSlot, setTimeSlot] = useState<TimeSlotState>({ status: "free" });
  // `mutate` est stable (voir useApiMutation), il peut figurer dans les dépendances.
  const { mutate: checkTimeSlot } = useApiMutation(api.seance.check_time_slot);

  useEffect(() => {
    if (!enabled || !date || !time || !duration) {
      setTimeSlot({ status: "free" });
      return;
    }

    // Pas de résultat affiché tant que la vérification du nouveau créneau n'est pas revenue.
    setTimeSlot({ status: "checking" });
    let stale = false;
    checkTimeSlot({ date, time, duration, excludeId, splitFromId })
      .then((check) => {
        if (!stale) {
          setTimeSlot(check.result ? { status: "conflict", conflict: check } : { status: "free", warning: check.warning });
        }
      })
      .catch((error: unknown) => {
        console.error("Error checking time slot:", error instanceof ConvexError ? error.data : error);
        // Échec de la vérification (réseau, auth...) : ne pas l'afficher comme un conflit.
        if (!stale) setTimeSlot({ status: "error" });
      });

    return () => {
      stale = true;
    };
  }, [enabled, date, time, duration, excludeId, splitFromId, checkTimeSlot]);

  return timeSlot;
};
