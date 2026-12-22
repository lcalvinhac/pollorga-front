"use client";

import { useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
import { ChartColumn } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatEuros, formatPercent, MISSING_TARIFF_LABEL } from "@/lib/billing";
import { capitalize, formatDate } from "@/lib/utils";
import { YearNavigator } from "./components/year-navigator";
import { RevenueChart } from "./components/revenue-chart";
import { MethodSplit } from "./components/method-split";
import { ExportCsvButton } from "./components/export-csv-button";

const YEAR_PARAM_REGEX = /^\d{4}$/;
const YEAR_MIN = 2000;

/** Année de `?year=YYYY`, ou l'année courante si le paramètre est absent ou invalide. */
const parseYearParam = (value: string | null, fallback: number): number => {
  if (!value || !YEAR_PARAM_REGEX.test(value)) return fallback;
  const year = Number(value);
  return year >= YEAR_MIN ? year : fallback;
};

const monthName = (month: number) =>
  capitalize(new Date(2000, month - 1, 1).toLocaleString("fr-FR", { month: "long" }));

/**
 * Page « Rapports » (étape F3.3) : chiffre d'affaires de l'année, facturé contre encaissé,
 * répartition par moyen de paiement, taux d'absence et export du livre des recettes.
 */
export default function ReportsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Jour local du client : Convex tourne en UTC.
  const [today] = useState(() => formatDate(new Date()));
  const currentYear = Number(today.slice(0, 4));
  const yearParam = searchParams.get("year");
  const year = useMemo(() => parseYearParam(yearParam, currentYear), [yearParam, currentYear]);

  const showYear = (next: number) => {
    if (next < YEAR_MIN) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", String(next));
    // history.replaceState met à jour useSearchParams sans requête serveur, comme sur la facturation.
    window.history.replaceState(null, "", `${pathname}?${params.toString()}`);
  };

  const report = useQuery(api.reports.year, { year, today });
  const isLoading = report === undefined;

  const billedTotal = report?.months.reduce((sum, m) => sum + m.billed, 0) ?? 0;
  const collectedTotal = report?.months.reduce((sum, m) => sum + m.collected, 0) ?? 0;
  const missingTariffCount = report?.months.reduce((sum, m) => sum + m.missingTariffCount, 0) ?? 0;
  // Année vide : les chiffres restent, le graphique, la répartition et le tableau des mois laissent place à une seule carte.
  const isEmptyYear = !isLoading && billedTotal === 0 && collectedTotal === 0 && missingTariffCount === 0;
  const attendance = report?.attendance;
  const absenceRate = attendance && attendance.pastCount > 0
    ? (attendance.missedCount / attendance.pastCount) * 100
    : null;

  return (
    <PageContainer>
      <PageHeader
        title="Rapports"
        description="Chiffre d'affaires de l'année, règlements reçus et absences."
        actions={
          <>
            <YearNavigator year={year} onChange={showYear} />
            <ExportCsvButton year={year} />
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Facturé en {year}</CardTitle>
          <CardContent>{isLoading ? <Skeleton className="h-9 w-28" /> : formatEuros(billedTotal)}</CardContent>
          <CardDescription className="flex flex-col gap-1">
            {isLoading ? (
              <Skeleton className="h-5 w-40" />
            ) : (
              <>
                <span>Séances de l&apos;année, comme sur la page Facturation</span>
                {missingTariffCount > 0 && (
                  <span className="tabular text-destructive">
                    {MISSING_TARIFF_LABEL} pour {missingTariffCount} {missingTariffCount > 1 ? "séances" : "séance"}
                  </span>
                )}
              </>
            )}
          </CardDescription>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Encaissé en {year}</CardTitle>
          <CardContent>{isLoading ? <Skeleton className="h-9 w-28" /> : formatEuros(collectedTotal)}</CardContent>
          <CardDescription className="flex flex-col gap-1">
            {isLoading ? (
              <Skeleton className="h-5 w-40" />
            ) : (
              <>
                <span>Règlements enregistrés, à leur date</span>
                {report.directPaymentElapsed > 0 && (
                  <span className="tabular">
                    Hors paiement direct : {formatEuros(report.directPaymentElapsed)} de séances passées
                  </span>
                )}
              </>
            )}
          </CardDescription>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Taux d&apos;absence</CardTitle>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-9 w-16" />
            ) : absenceRate === null ? (
              <span className="text-base font-normal text-muted-foreground">Aucune séance passée</span>
            ) : (
              `${formatPercent(absenceRate)} %`
            )}
          </CardContent>
          <CardDescription className="flex flex-col gap-1">
            {isLoading || !attendance ? (
              <Skeleton className="h-5 w-40" />
            ) : (
              <>
                <span className="tabular">
                  {attendance.missedCount} {attendance.missedCount > 1 ? "absences non excusées" : "absence non excusée"}{" "}
                  sur {attendance.pastCount} {attendance.pastCount > 1 ? "séances passées" : "séance passée"}
                </span>
                <span className="tabular">
                  {attendance.cancelledCount} {attendance.cancelledCount > 1 ? "séances annulées" : "séance annulée"}
                </span>
              </>
            )}
          </CardDescription>
        </Card>
      </div>

      {isEmptyYear ? (
        <EmptyState size="card" icon={ChartColumn} title={`Aucune séance ni règlement en ${year}`} />
      ) : (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="flex flex-col gap-4 p-5 lg:col-span-2">
          <h2 className="text-base font-semibold">Facturé et encaissé par mois</h2>
          {isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : billedTotal === 0 && collectedTotal === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Aucune séance ni règlement en {year}.</p>
          ) : (
            <RevenueChart months={report.months} year={year} />
          )}
        </Card>

        <Card className="flex flex-col gap-4 self-start p-5">
          <h2 className="text-base font-semibold">Règlements par moyen de paiement</h2>
          {isLoading ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <MethodSplit methods={report.methods} />
          )}
        </Card>
      </div>
      )}

      {/* Tableau des mois : valeurs exactes du graphique, comparables aux totaux de la facturation. */}
      {report && !isEmptyYear && (
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Mois</TableHead>
              <TableHead className="text-right">Facturé</TableHead>
              <TableHead className="text-right">Encaissé</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.months.map((m) => (
              <TableRow key={m.month}>
                <TableCell>{monthName(m.month)}</TableCell>
                <TableCell className="text-right tabular">
                  <div className="flex flex-col items-end">
                    <span>{formatEuros(m.billed)}</span>
                    {m.missingTariffCount > 0 && (
                      <span
                        className="text-xs text-destructive"
                        title={`${m.missingTariffCount} séance(s) sans tarif, non comptée(s) dans le montant`}
                      >
                        {MISSING_TARIFF_LABEL}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-right tabular">{formatEuros(m.collected)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell className="font-medium">Total {year}</TableCell>
              <TableCell className="text-right font-medium tabular">{formatEuros(billedTotal)}</TableCell>
              <TableCell className="text-right font-medium tabular">{formatEuros(collectedTotal)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      )}
    </PageContainer>
  );
}
