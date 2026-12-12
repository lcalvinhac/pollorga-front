"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { CalendarPlus, Dot, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/convex/_generated/api";
import { ConfirmModal } from "./modals/confirm-modal";
import type { DropdownMenuContentProps } from "@radix-ui/react-dropdown-menu";
import SeanceModal from "./modals/seance-create-modal";
import { useSeanceModal } from "@/store/use-seance-modal";
import { Button } from "./ui/button";
import type { Id } from "@/convex/_generated/dataModel";
import type { PatientStatus } from "@/convex/lib/patientStatus";
import { ConvexError } from "convex/values";

interface PatientActionsProps {
  children: React.ReactNode;
  side?: DropdownMenuContentProps["side"];
  sideOffset?: DropdownMenuContentProps["sideOffset"]
  id: Id<"patients">;
}

export const PatientActions = ({
  children,
  side,
  sideOffset,
  id,
}: PatientActionsProps) => {

  const removePatient = useApiMutation(api.patients.remove)
  const updatePatientStatus = useApiMutation(api.patients.updateStatus)

  const onUpdateStatus = (status: PatientStatus) => {
    updatePatientStatus.mutate({ id, status })
      .then(() => toast.success("Statut du patient mis à jour !"))
      .catch((error) => toast.error(error instanceof ConvexError ? String(error.data) : "Impossible de mettre à jour le statut du patient..."))
  }

  const { onOpen } = useSeanceModal();

  const onDelete = () => {
    removePatient.mutate({ id: id })
      .then(() => toast.success("Patient supprimé!"))
      .catch((error) => toast.error(error instanceof ConvexError ? String(error.data) : "La suppression du patient a échoué..."))
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={side}
        sideOffset={sideOffset}
        className="w-60"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Seance Create Button */}
        <SeanceModal
          patientId={id}
          header="Ajouter une séance ?"
          description="Choisissez d'ajouter une séance de suivi ou un bilan pour le patient"
        >
          <Button onClick={() => onOpen()} variant={"ghost"} className="w-full flex justify-start font-normal">
            <CalendarPlus className="h-4 w-4 mr-2" />
            Ajouter une séance
          </Button>
        </SeanceModal>

        {/* Status Dropdown Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
              <DropdownMenuItem>
                <Dot className="h-4 w-4 mr-2" />
                Statut du suivi
              </DropdownMenuItem>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="left"
            sideOffset={sideOffset}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Actif */}
            <DropdownMenuItem
              onClick={() => onUpdateStatus("active")}
              className="p-3 cursor-pointer hover:bg-none"
            >
              <div className="flex justify-center flex-1">
                <div className="rounded-sm flex justify-center items-center px-3 py-1 gap-2 text-sm text-brand bg-brand-soft w-full" >
                  <div className="h-[0.375rem] rounded-full aspect-square bg-brand" />
                  Actif
                </div>
              </div>
            </DropdownMenuItem>

            {/* Terminé */}
            <DropdownMenuItem
              onClick={() => onUpdateStatus("completed")}
              className="p-3 cursor-pointer hover:bg-accent"
            >
              <div className="flex justify-center flex-1">
                <div className="rounded-sm flex justify-center items-center px-3 py-1 gap-2 text-sm text-success bg-success-soft w-full" >
                  <div className="h-[0.375rem] rounded-full aspect-square bg-success" />
                  Terminé
                </div>
              </div>
            </DropdownMenuItem>

            {/* En cours */}
            <DropdownMenuItem
              onClick={() => onUpdateStatus("pending")}
              className="p-3 cursor-pointer"
            >
              <div className="flex justify-center flex-1">
                <div className="rounded-sm flex justify-center items-center px-3 py-1 gap-2 text-sm text-[hsl(38_70%_32%)] bg-gold-soft w-full" >
                  <div className="h-[0.375rem] rounded-full aspect-square bg-gold" />
                  En attente
                </div>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Delete Button */}
        <ConfirmModal
          header="Supprimer le patient ?"
          description="Cette action supprimera le patient et les séances associées définitivement. Êtes-vous sûr de continuer ?"
          onConfirm={onDelete}
          disabled={removePatient.pending}
        >
          <Button variant={"ghost"} className="w-full flex justify-start font-normal text-destructive">
            <Trash2 className="h-4 w-4 mr-2" />
            Supprimer
          </Button>
        </ConfirmModal>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}