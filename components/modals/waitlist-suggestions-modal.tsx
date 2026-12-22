"use client"

import { useRef } from "react";
import type { FunctionReturnType } from "convex/server";
import { CalendarPlus } from "lucide-react";
import type { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatDesiredSlot } from "@/convex/lib/waitlist";
import { formatDate, formatDateToFrLocale } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type WaitingPatient = FunctionReturnType<typeof api.waitlist.matches>[number];

interface WaitlistSuggestionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Élément qui reprend le focus à la fermeture, sauf si un créneau a été proposé. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  /** Créneau libéré par l'annulation. */
  date: string;
  time: string;
  suggestions: WaitingPatient[];
  /** Ouvre la modale de création de séance sur ce créneau, pour ce patient. */
  onPropose: (patientId: Id<"patients">) => void;
}

/**
 * Après l'annulation d'une séance (étape F4.3) : patients de la liste d'attente dont un créneau
 * souhaité contient la séance annulée, du plus ancien inscrit au plus récent.
 */
export const WaitlistSuggestionsModal = ({
  open,
  onOpenChange,
  returnFocusRef,
  date,
  time,
  suggestions,
  onPropose,
}: WaitlistSuggestionsModalProps) => {
  // « Proposer ce créneau » ouvre une autre modale : le focus ne doit pas revenir à la séance.
  const proposedRef = useRef(false);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={() => {
          proposedRef.current = false;
        }}
        onCloseAutoFocus={(event) => {
          if (proposedRef.current) {
            event.preventDefault();
            return;
          }
          if (!returnFocusRef?.current) return;
          event.preventDefault();
          returnFocusRef.current.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Créneau libéré</DialogTitle>
          <DialogDescription>
            Le {formatDateToFrLocale(date)} à {time}. {suggestions.length > 1
              ? `${suggestions.length} patients en attente souhaitent ce créneau :`
              : "Un patient en attente souhaite ce créneau :"}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex max-h-80 flex-col gap-3 overflow-y-auto">
          {suggestions.map((patient) => (
            <li
              key={patient._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="truncate font-medium">{patient.firstName} {patient.lastName}</span>
                <span className="text-xs text-muted-foreground">
                  En attente depuis le {formatDateToFrLocale(formatDate(new Date(patient.since)))}
                  {" · "}
                  {patient.desiredSlots.map(formatDesiredSlot).join(", ")}
                </span>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  proposedRef.current = true;
                  onOpenChange(false);
                  onPropose(patient._id);
                }}
              >
                <CalendarPlus />
                Proposer ce créneau
              </Button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="link">Fermer</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
