"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts";
import MonthNavigator from "./components/month-navigator";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import type { Id } from "@/convex/_generated/dataModel";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";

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

export default function BillingPage() {

  const router = useRouter();

  const [date, setDate] = useState(() => {
    const now = new Date();
    return {
      month: now.getMonth() + 1,
      year: now.getFullYear()
    };
  });

  const monthlySeances = useQuery(api.seance.get_monthly_billing, {
    month: date.month,
    year: date.year
  });

  // Mise à jour optimiste : le switch est contrôlé par la query, il bascule donc
  // immédiatement au lieu d'attendre le retour du serveur (annulée en cas d'erreur).
  const updateBillingStatus = useMutation(api.seance.update_billing_status).withOptimisticUpdate(
    (localStore, { patientId, month, year, isPayed }) => {
      const current = localStore.getQuery(api.seance.get_monthly_billing, { month, year });
      if (current === undefined) return;
      localStore.setQuery(
        api.seance.get_monthly_billing,
        { month, year },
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

  const stats = monthlySeances?.reduce(
    (acc, billing) => {
      acc.total += billing.sessionCount;
      acc.billed += (billing.sessionCount - billing.billableCount);
      acc.paid += billing.paidCount;
      return acc;
    },
    { total: 0, billed: 0, paid: 0 }
  ) ?? { total: 0, billed: 0, paid: 0 };

  const monthTotal = monthlySeances?.reduce((total, billing) => {
    if (billing.directPayment) {
      return total + billing.total;
    }
    const paidRatio = billing.sessionCount > 0 ? billing.paidCount / billing.sessionCount : 0;
    return total + (billing.total * paidRatio)
  }, 0) ?? 0;

  const billingProgress = stats.total > 0 ? ((stats.billed / stats.total) * 100).toFixed(1) : "0.0";
  const paymentProgress = stats.billed > 0 ?((stats.paid / stats.billed) * 100).toFixed(1) : "0.0";
  const chartData = [{ unbilledSeances: stats.total - (stats.billed + stats.paid), billedSeances: stats.billed, payedSeances: stats.paid }]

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

  const euros = (value: number) =>
    value.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

  return (
    <div className="flex flex-col gap-6 p-8">
      <PageHeader
        title="Facturation"
        description="Séances du mois, factures envoyées et paiements reçus."
        actions={
          <MonthNavigator
            currentDate={date}
            onChange={(newDate) => setDate(newDate)}
          />
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Séances du mois</CardTitle>
          <CardContent>{stats.total}</CardContent>
          <CardDescription>{euros(monthTotal)} encaissés</CardDescription>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Séances facturées</CardTitle>
          <CardContent>{stats.billed}</CardContent>
          <CardDescription className="flex flex-col gap-2">
            <span className="tabular">{billingProgress} % des séances</span>
            <Progress
              value={parseFloat(billingProgress)}
              className="[&>div]:bg-gold"
              />
          </CardDescription>
        </Card>

        <Card className="flex flex-col gap-3 p-5">
          <CardTitle>Séances payées</CardTitle>
          {billingProgress === "0.0" ? (
            <CardContent className="text-base font-normal text-muted-foreground">Aucune séance facturée pour l&apos;instant</CardContent>
          ) : (
            <>
              <CardContent>{stats.paid}</CardContent>
              <CardDescription className="flex flex-col gap-2">
                <span className="tabular">{paymentProgress} % des séances facturées</span>
                <Progress
                  value={parseFloat(paymentProgress)}
                  className="[&>div]:bg-brand"
                  />
              </CardDescription>
            </>
          )}
        </Card>

        {/* Diagramme état de facturation */}
        <Card className="flex flex-col p-5">
          <CardTitle>État de la facturation</CardTitle>
          <div className="flex flex-1 items-center">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square w-full max-w-[250px]">
              <RadialBarChart data={chartData} startAngle={90} endAngle={-270} innerRadius={100} outerRadius={150}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) - 12} className="fill-foreground text-3xl font-semibold">
                              {stats.total}
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 12} className="fill-muted-foreground text-sm">
                              séances ce mois-ci
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 40} className="fill-foreground text-lg font-medium">
                              {euros(monthTotal)}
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
                  className="stroke-transparent"
                />
                <RadialBar
                  dataKey="billedSeances"
                  fill="var(--color-billedSeances)"
                  stackId="a"
                  cornerRadius={99}
                  className="stroke-transparent"
                />
                <RadialBar
                  dataKey="unbilledSeances"
                  stackId="a"
                  cornerRadius={99}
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
                      {euros(billing.total)}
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
