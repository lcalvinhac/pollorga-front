"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatEuros, MISSING_TARIFF_LABEL } from "@/lib/billing";
import { capitalize, formatDate } from "@/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;

const UNKNOWN_OUTCOME =
  "Résultat de la relance inconnu. Vérifiez « Relancé le … » avant de la renvoyer.";

const formatPeriod = (year: number, month: number) =>
  capitalize(new Date(year, month - 1).toLocaleString("fr-FR", { month: "long", year: "numeric" }));

const formatDay = (timestamp: number) => new Date(timestamp).toLocaleDateString("fr-FR");

/** Ancienneté d'une facture depuis son émission, en jours. */
function ageLabel(issuedAt: number): string {
  const days = Math.max(Math.floor((Date.now() - issuedAt) / DAY_MS), 0);
  if (days === 0) return "Aujourd'hui";
  return `${days} ${days > 1 ? "jours" : "jour"}`;
}

/**
 * Filtre « Impayés » de la facturation (étape F3.2) : factures dont une séance facturée n'est pas
 * payée, de la plus ancienne à la plus récente, avec le bouton « Relancer » (app/api/send, mode
 * `reminder`). Hors signature du praticien, la relance ne contient que le montant, le numéro de
 * facture et le mois. Les factures de plus de deux ans avant l'année en cours ne sont pas lues
 * (UNPAID_LOOKBACK_YEARS, convex/invoices.ts).
 */
export function UnpaidList() {
  // Jour local du client : sert à borner les années lues (Convex tourne en UTC).
  const [today] = useState(() => formatDate(new Date()));
  const rows = useQuery(api.invoices.unpaid, { today });
  const [sendingId, setSendingId] = useState<Id<"invoices"> | null>(null);

  const sendReminder = async (invoiceId: Id<"invoices">) => {
    setSendingId(invoiceId);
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
      setSendingId(null);
    }
  };

  if (rows === undefined) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Chargement des impayés">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <Card>
        <p className="py-6 text-center text-sm text-muted-foreground">Aucune facture impayée.</p>
      </Card>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Facture</TableHead>
          <TableHead>Patient</TableHead>
          <TableHead>Mois</TableHead>
          <TableHead>Ancienneté</TableHead>
          <TableHead className="text-right">Reste dû</TableHead>
          <TableHead>Relance</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          // Une séance sans tarif compte 0 : pas de relance tant que le montant est incomplet.
          const canRemind = row.hasRecipient && row.amountDue > 0 && row.missingTariffCount === 0;
          const disabledReason = !row.hasRecipient
            ? "Aucune adresse e-mail valide pour ce patient"
            : row.missingTariffCount > 0
              ? "Tarif manquant : complétez-le avant de relancer"
              : undefined;
          return (
            <TableRow key={row.invoiceId}>
              <TableCell className="font-medium tabular">{row.number}</TableCell>
              <TableCell>
                <Link href={`/facturation/${row.patientId}`} className="transition-colors hover:text-brand">
                  {row.patientName}
                </Link>
              </TableCell>
              <TableCell>{formatPeriod(row.year, row.month)}</TableCell>
              <TableCell className="text-muted-foreground tabular" title={`Émise le ${formatDay(row.issuedAt)}`}>
                {ageLabel(row.issuedAt)}
              </TableCell>
              <TableCell className="text-right font-medium tabular">
                <div className="flex flex-col items-end">
                  <span>{formatEuros(row.amountDue)}</span>
                  {row.missingTariffCount > 0 && (
                    <span
                      className="text-xs font-normal text-destructive"
                      title={`${row.missingTariffCount} séance(s) sans tarif, non comptée(s) dans le montant`}
                    >
                      {MISSING_TARIFF_LABEL}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-col items-start gap-1">
                  <ConfirmModal
                    header="Envoyer une relance ?"
                    description={`Relance de la facture ${row.number} (${formatEuros(row.amountDue)}) à ${row.patientName} ou à son responsable légal. L'e-mail indique seulement le montant, le numéro de facture et le mois.`}
                    confirmLabel="Relancer"
                    onConfirm={() => void sendReminder(row.invoiceId)}
                    disabled={!canRemind || sendingId !== null}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!canRemind || sendingId !== null}
                      title={disabledReason}
                    >
                      <Send />
                      {sendingId === row.invoiceId ? "Envoi…" : "Relancer"}
                    </Button>
                  </ConfirmModal>
                  {row.lastReminderAt !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      Relancé le {formatDay(row.lastReminderAt)}
                    </span>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
