"use client"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { CalendarPlus, CircleDot, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/convex/_generated/api";
import { ConfirmModal } from "./modals/confirm-modal";
import type { DropdownMenuContentProps } from "@radix-ui/react-dropdown-menu";
import SeanceModal from "./modals/seance-create-modal";
import type { Id } from "@/convex/_generated/dataModel";
import type { PatientStatus } from "@/convex/lib/patientStatus";
import { convexErrorMessage } from "@/lib/convex-error";
import { useSeanceModal } from "@/store/use-seance-modal";
import { useRef, useState } from "react";

interface PatientActionsProps {
  children: React.ReactNode;
  side?: DropdownMenuContentProps["side"];
  sideOffset?: DropdownMenuContentProps["sideOffset"]
  id: Id<"patients">;
  firstName: string;
  lastName: string;
}

export const PatientActions = ({
  children,
  side,
  sideOffset,
  id,
  firstName,
  lastName,
}: PatientActionsProps) => {

  const removePatient = useApiMutation(api.patients.remove)
  const updatePatientStatus = useApiMutation(api.patients.updateStatus)
  const { onOpen: openSeanceModal } = useSeanceModal()
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  // SeanceModal s'ouvre depuis le store global : on ne le monte que pour cette ligne, le temps
  // qu'il est ouvert, sinon toutes les lignes ouvriraient le leur.
  const [isSeanceModalMounted, setIsSeanceModalMounted] = useState(false)
  // Les modales sont hors du menu, sans déclencheur : on leur indique où rendre le focus.
  const triggerRef = useRef<HTMLButtonElement>(null)

  const onUpdateStatus = (status: PatientStatus) => {
    updatePatientStatus.mutate({ id, status })
      .then(() => toast.success("Statut du patient mis à jour"))
      .catch((error) => toast.error(convexErrorMessage(error, "Le statut du patient n'a pas pu être mis à jour. Réessayez.")))
  }

  const onDelete = () => {
    removePatient.mutate({ id: id })
      .then(() => toast.success("Patient supprimé"))
      .catch((error) => toast.error(convexErrorMessage(error, "Le patient n'a pas pu être supprimé. Réessayez.")))
  }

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
          {/* Ajouter une séance */}
          <DropdownMenuItem
            onSelect={() => {
              setIsSeanceModalMounted(true)
              openSeanceModal()
            }}
            className="p-3 cursor-pointer"
          >
            <CalendarPlus className="h-4 w-4 mr-2" />
            Ajouter une séance
          </DropdownMenuItem>

          {/* Sous-menu Statut : un Sub (et non un DropdownMenu imbriqué) pour que Flèche bas passe à l'élément suivant au lieu de l'ouvrir ; il s'ouvre avec Flèche droite, Entrée ou Espace. */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="p-3 cursor-pointer">
              <CircleDot className="h-4 w-4 mr-2" />
              Statut du suivi
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent>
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

                {/* En attente */}
                <DropdownMenuItem
                  onClick={() => onUpdateStatus("pending")}
                  className="p-3 cursor-pointer"
                >
                  <div className="flex justify-center flex-1">
                    <div className="rounded-sm flex justify-center items-center px-3 py-1 gap-2 text-sm text-gold-foreground bg-gold-soft w-full" >
                      <div className="h-[0.375rem] rounded-full aspect-square bg-gold" />
                      En attente
                    </div>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          {/* Supprimer le patient */}
          <DropdownMenuItem
            onSelect={() => setIsDeleteModalOpen(true)}
            disabled={removePatient.pending}
            className="p-3 cursor-pointer text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {isSeanceModalMounted && (
        <SeanceModal
          patientId={id}
          header="Ajouter une séance"
          description={`Pour ${firstName} ${lastName}.`}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            triggerRef.current?.focus()
            setIsSeanceModalMounted(false)
          }}
        />
      )}

      <ConfirmModal
        open={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        returnFocusRef={triggerRef}
        header={`Supprimer ${firstName} ${lastName} ?`}
        description="Cette action supprimera définitivement le patient, ses séances, ses notes et son historique de facturation. Pour garder son dossier, passez plutôt son statut à « Terminé »."
        confirmLabel="Supprimer"
        destructive
        onConfirm={onDelete}
        disabled={removePatient.pending}
      />
    </>
  )
}