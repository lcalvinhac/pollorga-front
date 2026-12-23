"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { Pencil, ReceiptEuro, ClockFading, CalendarX2, CalendarClock, Info, Ban, UserX, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/convex/_generated/api";
import type { DropdownMenuContentProps } from "@radix-ui/react-dropdown-menu";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { UpdateModal } from "@/components/modals/update-modal";
import { SplitSeanceModal } from "@/components/modals/split-seance-modal";
import { useRef, useState } from "react";
import { NoteModal } from "@/components/modals/note-modal";
import { convexErrorMessage } from "@/lib/convex-error";
import type { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import type { AgendaSeance } from "./agenda";
import { formatDateToFrLocale } from "@/lib/utils";
import type { Attendance } from "@/convex/lib/attendance";
import { MISSED_SEANCE_LABEL } from "@/lib/billing";
import { useConvex } from "convex/react";
import { WaitlistSuggestionsModal, type WaitingPatient } from "@/components/modals/waitlist-suggestions-modal";

/** Ouvre la modale de création de séance sur ce créneau, pour ce patient (étape F4.3). */
export type ProposeSlotHandler = (slot: { patientId: Id<"patients">; date: string; time: string }) => void;

interface SeanceActionsProps {
  children: React.ReactNode;
  side?: DropdownMenuContentProps["side"];
  sideOffset?: DropdownMenuContentProps["sideOffset"];
  id: Id<"seances">;
  date: string;
  time: string;
  /** Durée de la séance en minutes. */
  duration: number;
  patientId: Id<"patients">;
  /** Prénom et nom du patient, `null` si le patient est introuvable. */
  patientName: string | null;
  /** Note de la séance, fournie par la query de l'agenda (`null` si aucune). */
  existingNote: AgendaSeance["note"];
  /** Séance déjà scindée (d'origine ou partie reportée) : `split_seance` la refuse, l'action est masquée. */
  isSplit: boolean;
  /** Statut de présence (étape F1.1) ; absent : séance prévue ou effectuée. */
  attendance: Attendance | undefined;
  /**
   * Étape F4.3 : après une annulation, les patients de la liste d'attente qui souhaitent ce
   * créneau sont proposés ; « Proposer ce créneau » appelle ce handler.
   */
  onProposeSlot: ProposeSlotHandler;
}

/** Message de succès de set_attendance, selon le nouveau statut. */
const ATTENDANCE_TOASTS: Record<"cancelled" | "missed" | "restored", string> = {
  cancelled: "Séance marquée annulée",
  missed: "Absence non excusée enregistrée",
  restored: "Séance rétablie",
};

export const SeanceActions = ({
  children,
  side,
  sideOffset,
  id,
  date,
  time,
  duration,
  patientId,
  patientName,
  existingNote,
  isSplit,
  attendance,
  onProposeSlot,
}: SeanceActionsProps) => {
  const removeSeance = useApiMutation(api.seance.remove);
  const updateSeance = useApiMutation(api.seance.update_date);
  const splitSeance = useApiMutation(api.seance.split_seance);
  const setAttendance = useApiMutation(api.seance.set_attendance);
  const addNote = useApiMutation(api.notes.add);
  const updateNote = useApiMutation(api.notes.update);
  const removeNote = useApiMutation(api.notes.remove);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isSplitModalOpen, setIsSplitModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [waitlistSuggestions, setWaitlistSuggestions] = useState<WaitingPatient[]>([]);
  const [isWaitlistModalOpen, setIsWaitlistModalOpen] = useState(false);
  const convex = useConvex();
  // Les modales sont hors du menu, sans déclencheur : on leur indique où rendre le focus.
  const triggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  const onNoteSubmit = (text: string) => {
    if (existingNote) {
      updateNote.mutate({ id: existingNote._id, text })
        .then(() => {
          toast.success("Note modifiée");
          setIsNoteModalOpen(false);
        })
        .catch(() => toast.error("La note n'a pas pu être modifiée. Réessayez."));
    } else {
      addNote.mutate({ text, patientId, seanceId: id })
        .then(() => {
          toast.success("Note ajoutée");
          setIsNoteModalOpen(false);
        })
        .catch(() => toast.error("La note n'a pas pu être ajoutée. Réessayez."));
    }
  };

  const onDeleteNote = () => {
    if (!existingNote) return;

    removeNote.mutate({ id: existingNote._id })
      .then(() => {
        toast.success("Note supprimée");
        setIsNoteModalOpen(false);
      })
      .catch(() => toast.error("La note n'a pas pu être supprimée. Réessayez."));
  };

  const onUpdate = (newDate: string, newTime: string) => {
    updateSeance.mutate({ id, date: newDate, time: newTime })
      .then(() => toast.success("Séance déplacée"))
      .catch((error) => toast.error(convexErrorMessage(error, "La séance n'a pas pu être déplacée. Réessayez.")));
  };

  const onDelete = () => {
    removeSeance.mutate({ id })
    .then(() => toast.success("Séance supprimée"))
    .catch(() => toast.error("La séance n'a pas pu être supprimée. Réessayez."))
  }

  // Une séance scindée reçoit le statut sur ses deux moitiés (set_attendance). Rétablir une séance
  // annulée reprend son créneau : refusé si une autre séance l'occupe entre-temps.
  const onSetAttendance = (next: "cancelled" | "missed" | undefined) => {
    setAttendance.mutate({ id, attendance: next })
      .then(() => {
        toast.success(ATTENDANCE_TOASTS[next ?? "restored"]);
        if (next === "cancelled") void suggestWaitingPatients();
      })
      .catch((error) => toast.error(convexErrorMessage(error, "Le statut de la séance n'a pas pu être modifié. Réessayez.")));
  };

  // Étape F4.3 : le créneau libéré est proposé aux patients en attente qui le souhaitent. Rien ne
  // s'affiche s'il n'y en a aucun ; un échec de lecture n'annule pas l'annulation, déjà faite.
  const suggestWaitingPatients = async () => {
    try {
      const matches = await convex.query(api.waitlist.matches, { seanceId: id });
      if (matches.length > 0) {
        setWaitlistSuggestions(matches);
        setIsWaitlistModalOpen(true);
      }
    } catch (error) {
      toast.error(convexErrorMessage(error, "La liste d'attente n'a pas pu être consultée."));
    }
  };

  const onSplitSeance = (newDate: string, newTime: string, newDuration: number) => {
    splitSeance.mutate({
      id,
      newDate,
      newTime,
      newDuration,
    })
    .then(() => toast.success("Séance écourtée"))
    .catch((error) => toast.error(convexErrorMessage(error, "La séance n'a pas pu être écourtée. Réessayez.")));
  };

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild ref={triggerRef}>
          {children}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={side}
          sideOffset={sideOffset}
          collisionPadding={{ bottom: 72 }}
          className="w-60"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Informations du patient */}
          <DropdownMenuItem onSelect={() => router.push(`/patients/${patientId}`)} className="p-3 cursor-pointer">
            <Info className="h-4 w-4 mr-2"/>
            Informations du patient
          </DropdownMenuItem>

          {/* Facturation */}
          <DropdownMenuItem onSelect={() => router.push(`/facturation/${patientId}?date=${date}`)} className="p-3 cursor-pointer">
            <ReceiptEuro className="h-4 w-4 mr-2"/>
            Facturation
          </DropdownMenuItem>

          {/* Ajouter / Modifier une note */}
          <DropdownMenuItem
            onSelect={() => setIsNoteModalOpen(true)}
            className="p-3 cursor-pointer"
          >
            <Pencil className="h-4 w-4 mr-2"/>
            {existingNote ? (
              <span className="flex items-center gap-2">
                Modifier la note
              </span>
            ) : (
              "Ajouter une note"
            )}
          </DropdownMenuItem>

          {/* Déplacer la séance */}
          <DropdownMenuItem onSelect={() => setIsUpdateModalOpen(true)}>
            <CalendarClock className="h-4 w-4 mr-2"/>
            Déplacer la séance
          </DropdownMenuItem>

          {/* Scinder la séance (une seule fois) */}
          {!isSplit && (
            <DropdownMenuItem onSelect={() => setIsSplitModalOpen(true)} className="p-3 cursor-pointer">
              <ClockFading className="h-4 w-4 mr-2"/>
              Séance écourtée ?
            </DropdownMenuItem>
          )}

          {/* Présence (étape F1.2) */}
          {attendance !== "cancelled" && (
            <DropdownMenuItem onSelect={() => onSetAttendance("cancelled")} disabled={setAttendance.pending}>
              <Ban className="h-4 w-4 mr-2"/>
              Marquer annulée
            </DropdownMenuItem>
          )}
          {attendance !== "missed" && (
            <DropdownMenuItem onSelect={() => onSetAttendance("missed")} disabled={setAttendance.pending}>
              <UserX className="h-4 w-4 mr-2"/>
              {MISSED_SEANCE_LABEL}
            </DropdownMenuItem>
          )}
          {(attendance === "cancelled" || attendance === "missed") && (
            <DropdownMenuItem onSelect={() => onSetAttendance(undefined)} disabled={setAttendance.pending}>
              <RotateCcw className="h-4 w-4 mr-2"/>
              Rétablir
            </DropdownMenuItem>
          )}

          {/* Supprimer la séance */}
          <DropdownMenuItem
            onSelect={() => setIsDeleteModalOpen(true)}
            disabled={removeSeance.pending}
            className="text-destructive"
          >
            <CalendarX2 className="h-4 w-4 mr-2"/>
            Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <NoteModal
        isOpen={isNoteModalOpen}
        onClose={() => setIsNoteModalOpen(false)}
        onSubmit={onNoteSubmit}
        onDelete={existingNote ? onDeleteNote : undefined}
        disabled={addNote.pending || updateNote.pending || removeNote.pending}
        initialText={existingNote?.text}
        mode={existingNote ? "edit" : "create"}
        returnFocusRef={triggerRef}
      />

      <UpdateModal
        open={isUpdateModalOpen}
        onOpenChange={setIsUpdateModalOpen}
        returnFocusRef={triggerRef}
        header="Déplacer la séance"
        onConfirm={onUpdate}
        disabled={updateSeance.pending}
        seanceId={id}
        currentDate={date}
        currentTime={time}
        duration={duration}
      />

      {!isSplit && (
        <SplitSeanceModal
          open={isSplitModalOpen}
          onOpenChange={setIsSplitModalOpen}
          returnFocusRef={triggerRef}
          header="Déplacer la séance écourtée"
          onConfirm={onSplitSeance}
          disabled={splitSeance.pending}
          seanceId={id}
          originalDuration={duration}
        />
      )}

      <WaitlistSuggestionsModal
        open={isWaitlistModalOpen}
        onOpenChange={setIsWaitlistModalOpen}
        returnFocusRef={triggerRef}
        date={date}
        time={time}
        suggestions={waitlistSuggestions}
        onPropose={(waitingPatientId) => onProposeSlot({ patientId: waitingPatientId, date, time })}
      />

      <ConfirmModal
        open={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        returnFocusRef={triggerRef}
        header={patientName
          ? `Supprimer la séance de ${patientName} du ${formatDateToFrLocale(date)} à ${time} ?`
          : `Supprimer la séance du ${formatDateToFrLocale(date)} à ${time} ?`}
        description="La séance sera définitivement supprimée."
        confirmLabel="Supprimer"
        destructive
        onConfirm={onDelete}
        disabled={removeSeance.pending}
      />
    </>
  )
}