"use client";

import { useId, useState } from "react";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS, isPaymentMethod, type PaymentMethod } from "@/convex/lib/paymentMethod";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { formatEuros } from "@/lib/billing";
import { formatDate, formatDateToFrLocale, formatMonth, type YearMonth } from "@/lib/utils";
import DateSelect from "@/components/date-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";

/** Montant saisi ("26", "22,50") en euros, ou `null` s'il n'est pas un nombre strictement positif. */
function parseAmount(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return amount > 0 ? amount : null;
}

const amountToInput = (amount: number) => (amount > 0 ? String(amount).replace(".", ",") : "");

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: Id<"patients">;
  patientName: string;
  period: YearMonth;
}

/**
 * Règlements d'un patient pour un mois (étape F3.1) : liste, suppression et saisie d'un nouveau
 * règlement (montant pré-rempli avec le reste à payer, moyen, date). Les séances couvertes sont
 * marquées payées par payments.record.
 */
export function PaymentDialog({ open, onOpenChange, patientId, patientName, period }: PaymentDialogProps) {
  const amountId = useId();
  const methodId = useId();
  const dateLabelId = useId();
  const amountErrorId = useId();

  const state = useQuery(
    api.payments.for_month,
    open ? { patientId, year: period.year, month: period.month } : "skip",
  );
  const { mutate: record, pending: recording } = useApiMutation(api.payments.record);
  const { mutate: removePayment, pending: removing } = useApiMutation(api.payments.remove);
  const { mutate: updateBillingStatus, pending: unmarking } = useApiMutation(api.seance.update_billing_status);

  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [date, setDate] = useState<string | undefined>(() => formatDate(new Date()));
  const [amountError, setAmountError] = useState<string>();
  const [prefilled, setPrefilled] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // À chaque ouverture, repartir d'un formulaire vide (fait au rendu, comme split-seance-modal).
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setAmount("");
      setMethod("");
      setDate(formatDate(new Date()));
      setAmountError(undefined);
      setPrefilled(false);
    }
  }
  // Montant pré-rempli avec le reste à payer dès que les règlements du mois sont chargés.
  if (open && state !== undefined && !prefilled) {
    setPrefilled(true);
    setAmount(amountToInput(state.remaining));
  }

  const pending = recording || removing || unmarking;
  const monthLabel = `${formatMonth(`${period.year}-${String(period.month).padStart(2, "0")}-01`)} ${period.year}`;
  const currentYear = new Date().getFullYear();

  const handleRecord = async () => {
    const parsed = parseAmount(amount);
    if (parsed === null) {
      setAmountError("Saisissez un montant en euros, par exemple 26 ou 22,50.");
      return;
    }
    if (!method) {
      toast.warning("Choisissez le moyen de paiement");
      return;
    }
    if (!date) {
      toast.warning("Choisissez la date du règlement");
      return;
    }
    setAmountError(undefined);
    try {
      const result = await record({ patientId, year: period.year, month: period.month, amount: parsed, method, date });
      if (result.paidCount === result.seanceCount) {
        toast.success(`Règlement enregistré : séances de ${monthLabel.toLowerCase()} payées`);
      } else {
        toast.success(`Règlement enregistré : ${result.paidCount} séance(s) payée(s) sur ${result.seanceCount}`);
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(convexErrorMessage(error, "Le règlement n'a pas pu être enregistré. Réessayez."));
    }
  };

  const handleRemove = async (id: Id<"payments">) => {
    try {
      await removePayment({ id });
      toast.success("Règlement supprimé");
      // Le reste à payer change : le montant est de nouveau pré-rempli.
      setPrefilled(false);
    } catch (error) {
      toast.error(convexErrorMessage(error, "Le règlement n'a pas pu être supprimé. Réessayez."));
    }
  };

  // Séances payées avant l'étape F3.1, sans règlement : seul moyen de revenir en arrière.
  const handleUnmark = async () => {
    try {
      await updateBillingStatus({ patientId, year: period.year, month: period.month, isPayed: false });
      toast.success(`Séances de ${patientName} marquées non payées`);
      setPrefilled(false);
    } catch (error) {
      toast.error(convexErrorMessage(error, "Le statut de paiement n'a pas pu être mis à jour. Réessayez."));
    }
  };

  const allSettled = state !== undefined && state.seanceCount > 0 && state.remaining === 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Paiement de {patientName}</DialogTitle>
          <DialogDescription>Séances de {monthLabel.toLowerCase()}</DialogDescription>
        </DialogHeader>

        {state === undefined ? (
          <div className="flex flex-col gap-3 py-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <div className="flex flex-col gap-4 py-2">
            {state.payments.length > 0 && (
              <section className="flex flex-col gap-2">
                <h3 className="text-sm font-medium">Règlements reçus</h3>
                <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
                  {state.payments.map((payment) => (
                    <li key={payment._id} className="flex items-center gap-3 px-3 py-2 text-sm">
                      <span className="tabular">{formatDateToFrLocale(payment.date)}</span>
                      <span className="text-muted-foreground">{PAYMENT_METHOD_LABELS[payment.method]}</span>
                      <span className="ml-auto font-medium tabular">{formatEuros(payment.amount)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        disabled={pending}
                        aria-label={`Supprimer le règlement du ${formatDateToFrLocale(payment.date)}`}
                        onClick={() => void handleRemove(payment._id)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {state.paidWithoutPaymentCount > 0 && (
              <div className="flex flex-col items-start gap-1 text-sm text-muted-foreground">
                <p>
                  {state.paidWithoutPaymentCount > 1
                    ? `${state.paidWithoutPaymentCount} séances marquées payées sans règlement enregistré.`
                    : "1 séance marquée payée sans règlement enregistré."}
                </p>
                {state.payments.length === 0 && (
                  <Button type="button" variant="link" className="h-auto p-0" disabled={pending} onClick={() => void handleUnmark()}>
                    Marquer non payé
                  </Button>
                )}
              </div>
            )}

            {state.seanceCount === 0 ? (
              state.paidWithoutPaymentCount === 0 && (
                <p className="text-sm text-muted-foreground">Aucune séance à régler pour ce mois.</p>
              )
            ) : allSettled ? (
              <p className="text-sm text-muted-foreground">Toutes les séances du mois sont réglées.</p>
            ) : (
              <section className="flex flex-col gap-4">
                <p className="text-sm">
                  Reste à payer : <span className="font-medium tabular">{formatEuros(state.remaining)}</span>
                </p>
                <div className="space-y-2">
                  <Label htmlFor={amountId} className="text-xs font-normal">Montant (€)</Label>
                  <Input
                    id={amountId}
                    inputMode="decimal"
                    value={amount}
                    disabled={pending}
                    aria-invalid={amountError ? true : undefined}
                    aria-describedby={amountError ? amountErrorId : undefined}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                  <FieldError id={amountErrorId} message={amountError} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={methodId} className="text-xs font-normal">Moyen de paiement</Label>
                  <NativeSelect
                    id={methodId}
                    value={method}
                    placeholder="Choisir le moyen de paiement"
                    disabled={pending}
                    onChange={(e) => {
                      if (isPaymentMethod(e.target.value)) setMethod(e.target.value);
                    }}
                  >
                    {PAYMENT_METHODS.map((value) => (
                      <option key={value} value={value} className="text-foreground">
                        {PAYMENT_METHOD_LABELS[value]}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-2">
                  <Label id={dateLabelId} className="text-xs font-normal">Date du règlement</Label>
                  <DateSelect
                    labelledBy={dateLabelId}
                    value={date}
                    minYear={currentYear - 2}
                    maxYear={currentYear}
                    disabled={pending}
                    onChange={(selected) => setDate(selected ? formatDate(selected) : undefined)}
                  />
                </div>
              </section>
            )}
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="link">Fermer</Button>
          </DialogClose>
          {state !== undefined && state.seanceCount > 0 && !allSettled && (
            <Button type="button" disabled={pending} onClick={() => void handleRecord()}>
              Enregistrer le règlement
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
