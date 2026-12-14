"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Label, PolarRadiusAxis, RadialBar, RadialBarChart, Sector, type SectorProps } from "recharts";
import MonthNavigator from "./components/month-navigator";
import PractitionerProfileBanner from "./components/practitioner-profile-banner";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import type { Id } from "@/convex/_generated/dataModel";
import { PageHeader } from "@/components/layout/page-header";
import { cn, formatDate, toYearMonth, type YearMonth } from "@/lib/utils";
import { computeBillingStats, formatEuros, formatPercent } from "@/lib/billing";

// Recharts gives each sector role="img" without a name. The container already
// carries role="img" and an aria-label, so the sectors are hidden from assistive technology.
function HiddenSector(props: SectorProps) {
  return <Sector {...props} aria-hidden="true" />;
}

const chartConfig = {
  billedSeances: {
    label: "Séances facturées",
    color: "hsl(var(--chart-2))",
  },
  payedSeances: {
    label: "Séances payées",
    color: "hsl(var(--chart-1))",
  },
  unbilledSeances: {
    label: "Séances non facturées",
    color: "hsl(var(--muted))",
  },
} satisfies ChartConfig

const MONTH_PARAM_REGEX = /^(\d{4})-(\d{2})$/;

/** Mois de `?month=YYYY-MM`, ou le mois courant si le paramètre est absent ou invalide. */
const parseMonthParam = (value: string | null): YearMonth => {
  const match = value ? MONTH_PARAM_REGEX.exec(value) : null;
  if (!match) return toYearMonth();
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? { year, month } : toYearMonth();
};

const formatMonthParam = ({ year, month }: YearMonth): string =>
  `${year}-${String(month).padStart(2, "0")}`;

export default function BillingPage() {

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const monthParam = searchParams.get("month");

  // Mois affiché, lu dans `?month=YYYY-MM` pour survivre à un rechargement.
  const date = useMemo(() => parseMonthParam(monthParam), [monthParam]);

  const showMonth = (month: YearMonth) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", formatMonthParam(month));
    // history.replaceState met à jour useSearchParams sans requête serveur, contrairement à router.replace.
    window.history.replaceState(null, "", `${pathname}?${params.toString()}`);
  };

  // Jour local : les séances en paiement direct ne comptent comme encaissées qu'une fois passées.
  const today = formatDate(new Date());

  const monthlySeances = useQuery(api.seance.get_monthly_billing, {
    month: date.month,
    year: date.year,
    today,
  });

  // Mise à jour optimiste : le switch est contrôlé par la query, il bascule donc
  // immédiatement au lieu d'attendre le retour du serveur (annulée en cas d'erreur).
  const updateBillingStatus = useMutation(api.seance.update_billing_status).withOptimisticUpdate(
    (localStore, { patientId, month, year, isPayed }) => {
      const current = localStore.getQuery(api.seance.get_monthly_billing, { month, year, today });
      if (current === undefined) return;
      localStore.setQuery(
        api.seance.get_monthly_billing,
        { month, year, today },
        current.map((billing) =>
          billing.patientId === patientId
            ? {
                ...billing,
                paidCount: isPayed ? billing.sessionCount : 0,
                seances: billing.seances.map((seance) => ({ ...seance, isPayed })),
              }
            : billing
        )
      );
    }
  );

  // Tant que le mois n'est pas chargé, les cartes affichent des squelettes plutôt qu'un faux zéro.
  const isLoading = monthlySeances === undefined;
  const stats = computeBillingStats(monthlySeances);
  const { monthTotal, billingProgress, paymentProgress } = stats;
  const chartData = [{ unbilledSeances: stats.total - (stats.billed + stats.paid), billedSeances: stats.billed, payedSeances: stats.paid }]
  // Une séance payée est le plus souvent aussi facturée : les deux nombres se recoupent,
  // les non facturées se déduisent donc des seules facturées.
  const chartLabel = isLoading
    ? "État de la facturation : chargement en cours"
    : `État de la facturation. Séances du mois : ${stats.total} ; facturées : ${stats.billed} ; payées : ${stats.paid} ; non facturées : ${stats.total - stats.billed}`;

  const setBillingState = async (patientId: Id<"patients">, currentPaymentStatus: boolean, patientName: string) => {
    try {
      await updateBillingStatus({
        patientId,
        month: date.month,
        year: date.year,
        isPayed: currentPaymentStatus
      });

      toast.success("Statut de facturation mis à jour pour " + patientName);

    } catch (error) {
      console.error("Impossible de mettre à jour le statut de facturation", error);
      toast.error(`Impossible de mettre à jour le statut de facturation pour ${patientName}`);
    }
  }

  return (
    <div className="flex flex-col gap-6 p-8">
      <PageHeader
        title="Facturation"
        description="Séances du mois, factures envoyées et paiements reçus."
        actions={
          <MonthNavigator
            currentDate={date}
            onChange={showMonth}
          />
        }
      />

      <PractitionerProfileBanner />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Séances du mois</CardTitle>
          <CardContent>{isLoading ? <Skeleton className="h-9 w-16" /> : stats.total}</CardContent>
          <CardDescription>
            {isLoading ? <Skeleton className="h-5 w-28" /> : `${formatEuros(monthTotal)} encaissés`}
          </CardDescription>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Séances facturées</CardTitle>
          <CardContent>{isLoading ? <Skeleton className="h-9 w-16" /> : stats.billed}</CardContent>
          <CardDescription className="flex flex-col gap-2">
            {isLoading ? (
              <Skeleton className="h-5 w-28" />
            ) : (
              <span className="tabular">{formatPercent(billingProgress)} % des séances</span>
            )}
            <Progress
              value={billingProgress}
              aria-label="Progression de la facturation"
              className="[&>div]:bg-gold"
              />
          </CardDescription>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Séances payées</CardTitle>
          {isLoading ? (
            <>
              <CardContent><Skeleton className="h-9 w-16" /></CardContent>
              <CardDescription><Skeleton className="h-5 w-40" /></CardDescription>
            </>
          ) : stats.paid === 0 && stats.billed === 0 ? (
            <CardContent className="text-base font-normal text-muted-foreground">Aucune séance facturée pour l&apos;instant</CardContent>
          ) : (
            <>
              <CardContent>{stats.paid}</CardContent>
              <CardDescription className="flex flex-col gap-2">
                <span className="tabular">{formatPercent(paymentProgress)} % des séances facturées ou payées</span>
                <Progress
                  value={paymentProgress}
                  aria-label="Progression des paiements"
                  className="[&>div]:bg-brand"
                  />
              </CardDescription>
            </>
          )}
        </Card>

        {/* Diagramme état de facturation */}
        <Card className="flex flex-col self-start p-5">
          <CardTitle>État de la facturation</CardTitle>
          <div className="relative flex items-center">
            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                <Skeleton className="h-8 w-12" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-20" />
              </div>
            )}
            <ChartContainer
              config={chartConfig}
              role="img"
              aria-label={chartLabel}
              className="mx-auto aspect-square w-full max-w-[250px]"
            >
              <RadialBarChart data={chartData} startAngle={90} endAngle={-270} innerRadius={100} outerRadius={150}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                  <Label
                    content={({ viewBox }) => {
                      if (!isLoading && viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) - 12} className="fill-foreground text-3xl font-semibold">
                              {stats.total}
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 12} className="fill-muted-foreground text-sm">
                              {stats.total > 1 ? "séances" : "séance"} ce mois-ci
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 40} className="fill-foreground text-lg font-medium">
                              {formatEuros(monthTotal)}
                            </tspan>
                          </text>
                        )
                      }
                    }}
                  />
                </PolarRadiusAxis>
                <RadialBar
                  dataKey="payedSeances"
                  fill="var(--color-payedSeances)"
                  stackId="a"
                  cornerRadius={99}
                  shape={HiddenSector}
                  className="stroke-transparent"
                />
                <RadialBar
                  dataKey="billedSeances"
                  fill="var(--color-billedSeances)"
                  stackId="a"
                  cornerRadius={99}
                  shape={HiddenSector}
                  className="stroke-transparent"
                />
                <RadialBar
                  dataKey="unbilledSeances"
                  stackId="a"
                  cornerRadius={99}
                  shape={HiddenSector}
                  fill="var(--color-unbilledSeances)"
                  className="stroke-transparent"
                />
              </RadialBarChart>
            </ChartContainer>
          </div>
        </Card>

        <div className="md:col-span-2">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Patient</TableHead>
                <TableHead className="text-right">Séances</TableHead>
                <TableHead>Payé</TableHead>
                <TableHead>Méthode</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlySeances?.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="py-6 text-center text-muted-foreground">
                    Aucune séance ce mois-ci.
                  </TableCell>
                </TableRow>
              )}
              {monthlySeances?.map((billing) => {
                return (
                  <TableRow key={billing.patientId}>
                    <TableCell className="font-medium">
                      <button
                        type="button"
                        className="text-left transition-colors hover:text-brand"
                        onClick={() => router.push(`/facturation/${billing.patientId}`)}
                      >
                        {billing.patientName}
                      </button>
                    </TableCell>
                    <TableCell className="text-right tabular">
                      {billing.sessionCount}
                    </TableCell>
                    <TableCell>
                      {billing.directPayment ?
                        <span className="text-muted-foreground">—</span> : (
                          <div className="flex items-center gap-2">
                            <Switch
                              aria-label={`Paiement reçu pour ${billing.patientName}`}
                              // Payé quand le patient a au moins une séance ce mois-ci et qu'elles sont toutes marquées payées en base.
                              checked={billing.sessionCount > 0 && billing.paidCount === billing.sessionCount}
                              onCheckedChange={(checked) => void setBillingState(billing.patientId, checked, billing.patientName)}
                            />
                            {billing.paidCount > 0 && billing.paidCount < billing.sessionCount && (
                              <span
                                className={cn("text-xs text-muted-foreground tabular")}
                                title={`${billing.paidCount} séance(s) payée(s) sur ${billing.sessionCount}`}
                              >
                                {billing.paidCount}/{billing.sessionCount} payées
                              </span>
                            )}
                          </div>
                        )
                      }
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {billing.directPayment ? "Paiement direct" : "Facturation"}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular">
                      {formatEuros(billing.total)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};
