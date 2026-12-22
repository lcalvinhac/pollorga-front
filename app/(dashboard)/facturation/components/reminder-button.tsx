"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { Button } from "@/components/ui/button";
import { formatEuros } from "@/lib/billing";
import { cn } from "@/lib/utils";

const UNKNOWN_OUTCOME =
  "Résultat de la relance inconnu. Vérifiez « Relancé le … » avant de la renvoyer.";

export const formatReminderDay = (timestamp: number) => new Date(timestamp).toLocaleDateString("fr-FR");

interface ReminderButtonProps {
  invoiceId: Id<"invoices">;
  /** Numéro de la facture (convex/invoices.ts). */
  number: string;
  /** Reste dû, en euros (invoices.unpaid ou invoices.reminder_status). */
  amountDue: number;
  missingTariffCount: number;
  lastReminderAt?: number;
  patientName: string;
  /** Le patient (ou son responsable légal, F1.4) a une adresse e-mail valide. */
  hasRecipient: boolean;
  /** Désactive le bouton en plus des règles propres à la relance (ex. changement de patient en cours). */
  disabled?: boolean;
  className?: string;
}

/**
 * Seul chemin d'envoi d'une relance d'impayé (étape F3.2), utilisé par la liste « Impayés » de
 * /facturation et par /facturation/[patientId] : POST /api/send en mode `reminder`, qui relit
 * montant, numéro, mois et destinataire côté serveur et enregistre « Relancé le … ». Hors
 * signature du praticien, la relance ne contient que le montant, le numéro de facture et le mois.
 */
export function ReminderButton({
  invoiceId,
  number,
  amountDue,
  missingTariffCount,
  lastReminderAt,
  patientName,
  hasRecipient,
  disabled = false,
  className,
}: ReminderButtonProps) {
  const [isSending, setIsSending] = useState(false);

  // Une séance sans tarif compte 0 : pas de relance tant que le montant est incomplet.
  const canRemind = hasRecipient && amountDue > 0 && missingTariffCount === 0;
  const disabledReason = !hasRecipient
    ? "Aucune adresse e-mail valide pour ce patient"
    : missingTariffCount > 0
      ? "Tarif manquant : complétez-le avant de relancer"
      : undefined;
  const isDisabled = !canRemind || isSending || disabled;

  const sendReminder = async () => {
    setIsSending(true);
    try {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "reminder", invoiceId }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: unknown; lastReminderAt?: unknown };
      if (!response.ok) {
        // Sans message de la route, l'erreur vient de la plateforme : l'e-mail a pu partir.
        toast.error(typeof body.error === "string" ? body.error : UNKNOWN_OUTCOME);
        return;
      }
      if (body.lastReminderAt === null) {
        // L'e-mail est parti mais sa date n'a pas été enregistrée : ne pas renvoyer.
        toast.warning("Relance envoyée, mais sa date n'a pas pu être enregistrée. Ne la renvoyez pas.");
        return;
      }
      toast.success("Relance envoyée");
    } catch {
      // Erreur réseau : la relance a pu partir avant la coupure.
      toast.error(UNKNOWN_OUTCOME);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className={cn("flex flex-col items-start gap-1", className)}>
      <ConfirmModal
        header="Envoyer une relance ?"
        description={`Relance de la facture ${number} (${formatEuros(amountDue)}) à ${patientName} ou à son responsable légal. L'e-mail indique seulement le montant, le numéro de facture et le mois.`}
        confirmLabel="Relancer"
        onConfirm={() => void sendReminder()}
        disabled={isDisabled}
      >
        <Button variant="outline" size="sm" disabled={isDisabled} title={disabledReason}>
          <Send />
          {isSending ? "Envoi…" : "Relancer"}
        </Button>
      </ConfirmModal>
      {lastReminderAt !== undefined && (
        <span className="text-xs text-muted-foreground">Relancé le {formatReminderDay(lastReminderAt)}</span>
      )}
    </div>
  );
}
