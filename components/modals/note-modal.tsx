"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Trash2 } from "lucide-react";
import { ConfirmModal } from "./confirm-modal";

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDelete?: () => void;
  onSubmit: (text: string) => void;
  disabled?: boolean;
  initialText?: string;
  mode?: "create" | "edit";
  /**
   * Élément qui reprend le focus à la fermeture. Sans `DialogTrigger`, Radix
   * laisse sinon le focus sur `<body>`.
   */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
}

export const NoteModal = ({
  isOpen,
  onClose,
  onDelete,
  onSubmit,
  disabled,
  initialText = "",
  mode = "create",
  returnFocusRef,
}: NoteModalProps) => {
  const [text, setText] = useState(initialText);

  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  const handleSubmit = () => {
    onSubmit(text);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef?.current) return;
          event.preventDefault();
          returnFocusRef.current.focus();
        }}
      >
        <DialogHeader>
            <DialogTitle className="mt-4 flex items-center justify-between">
              {mode === "create" ? "Ajouter une note" : "Modifier la note"}
              {mode === "edit" && onDelete && (
                <ConfirmModal
                  header="Supprimer la note"
                  description="La note sera définitivement supprimée. Continuer ?"
                  onConfirm={onDelete}
                  disabled={disabled}
                  confirmLabel="Supprimer"
                  destructive
                >
                  <Button
                    variant={"ghost"}
                    className="text-sm justify-start font-normal p-3 cursor-pointer text-destructive"
                  >
                    <Trash2 className="h-4 w-4"/>
                    Supprimer
                  </Button>
                </ConfirmModal>
              )}
            </DialogTitle>
        </DialogHeader>
        <Textarea
          placeholder="Écrivez votre note ici..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-[200px] bg-card"
        />
        <div className="flex justify-end gap-2">
          <Button variant="link" onClick={onClose}>
            Annuler
          </Button>
          <Button variant={"secondary"} onClick={handleSubmit} disabled={disabled || !text}>
            Enregistrer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
