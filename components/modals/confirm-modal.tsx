"use client"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogCancel,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogHeader,
  AlertDialogAction
} from "@/components/ui/alert-dialog"
import { buttonVariants } from "@/components/ui/button"

interface ConfirmModalProps {
  /** Déclencheur de la modale. À omettre quand l'ouverture est pilotée par `open`. */
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Élément qui reprend le focus à la fermeture, quand il n'y a pas de déclencheur. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  onConfirm: () => void;
  disabled?: boolean;
  header: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
}

export const ConfirmModal = ({
  children,
  open,
  onOpenChange,
  returnFocusRef,
  onConfirm,
  disabled,
  header,
  description,
  confirmLabel = "Confirmer",
  destructive = false,
}: ConfirmModalProps) => {

  const handleConfirm = () => {
    onConfirm()
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {children && (
        <AlertDialogTrigger disabled={disabled} asChild>
          {children}
        </AlertDialogTrigger>
      )}
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef?.current) return;
          event.preventDefault();
          returnFocusRef.current.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{header}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction
            disabled={disabled}
            onClick={handleConfirm}
            className={destructive ? buttonVariants({ variant: "destructive" }) : undefined}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}