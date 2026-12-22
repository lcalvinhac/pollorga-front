"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CircleCheck } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatEuros, MISSING_TARIFF_LABEL } from "@/lib/billing";
import { capitalize, formatDate } from "@/lib/utils";
import { formatReminderDay, ReminderButton } from "./reminder-button";

const DAY_MS = 24 * 60 * 60 * 1000;

const formatPeriod = (year: number, month: number) =>
  capitalize(new Date(year, month - 1).toLocaleString("fr-FR", { month: "long", year: "numeric" }));

/** Ancienneté d'une facture depuis son émission, en jours. */
function ageLabel(issuedAt: number): string {
  const days = Math.max(Math.floor((Date.now() - issuedAt) / DAY_MS), 0);
  if (days === 0) return "Aujourd'hui";
  return `${days} ${days > 1 ? "jours" : "jour"}`;
}

/**
 * Filtre « Impayés » de la facturation (étape F3.2) : factures dont une séance facturée n'est pas
 * payée, de la plus ancienne à la plus récente, avec le bouton « Relancer » (ReminderButton, seul
 * chemin de relance, partagé avec /facturation/[patientId]). Les factures de plus de deux ans avant l'année en cours ne sont pas lues
 * (UNPAID_LOOKBACK_YEARS, convex/invoices.ts).
 */
export function UnpaidList() {
  // Jour local du client : sert à borner les années lues (Convex tourne en UTC).
  const [today] = useState(() => formatDate(new Date()));
  const rows = useQuery(api.invoices.unpaid, { today });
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
      <EmptyState
        size="card"
        icon={CircleCheck}
        title="Aucune facture impayée"
      />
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
        {rows.map((row) => (
            <TableRow key={row.invoiceId}>
              <TableCell className="font-medium tabular">{row.number}</TableCell>
              <TableCell>
                <Link href={`/facturation/${row.patientId}`} className="transition-colors hover:text-brand">
                  {row.patientName}
                </Link>
              </TableCell>
              <TableCell>{formatPeriod(row.year, row.month)}</TableCell>
              <TableCell className="text-muted-foreground tabular" title={`Émise le ${formatReminderDay(row.issuedAt)}`}>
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
                <ReminderButton
                  invoiceId={row.invoiceId}
                  number={row.number}
                  amountDue={row.amountDue}
                  missingTariffCount={row.missingTariffCount}
                  lastReminderAt={row.lastReminderAt}
                  patientName={row.patientName}
                  hasRecipient={row.hasRecipient}
                />
              </TableCell>
            </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
