"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PersonStandingIcon } from "lucide-react";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts";
import MonthNavigator from "./components/month-navigator";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Id } from "@/convex/_generated/dataModel";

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
    color: "lightgrey",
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

  const updateBillingStatus = useMutation(api.seance.update_billing_status);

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

  const setBillingState = async (patientId: string, currentPaymentStatus: boolean, patientName: string) => {
    try {
      await updateBillingStatus({
        patientId: patientId as Id<"patients">,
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
    <div className="flex flex-col p-6 gap-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Résumé de la facturation</h1>
        <MonthNavigator
          currentDate={date}
          onChange={(newDate) => setDate(newDate)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 flex flex-col justify-between">
          <CardTitle className="">Total Séances</CardTitle>
          <CardContent className="text-3xl">{stats.total}</CardContent>
        </Card>

        <Card className="p-4">
          <CardTitle className="">Séances facturées</CardTitle>
          <CardContent>
            <div>{stats.billed}</div>
          </CardContent>
          <CardDescription>
            <div>{billingProgress}%</div>
            <Progress
              value={parseFloat(billingProgress)}
              className="bg-backgroundLight [&>div]:bg-primary-foreground"
              />
          </CardDescription>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <CardTitle className="">Séances payées</CardTitle>
          {billingProgress === "0.0" ? (
            <CardContent className="text-xl">Aucune séance facturée pour l&apos;instant</CardContent>
          ) : (
            <>
              <CardContent>
                <p>{stats.paid}</p>
              </CardContent>
              <CardDescription>
                <p>{paymentProgress}%</p>
                <Progress
                  value={parseFloat(paymentProgress)}
                  className="bg-backgroundLight [&>div]:bg-primary-foreground"
                  />
              </CardDescription>
            </>
          )}
        </Card>

        {/* Diagramme état de facturation */}
        <div className="">
        <Card className="flex flex-col">
          <CardHeader className="items-center pb-0">
            <CardTitle>Etat de la facturation</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 items-center">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square w-full max-w-[250px]">
              <RadialBarChart data={chartData} startAngle={90} endAngle={-270} innerRadius={100} outerRadius={150}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent className="bg-white" />} />
                <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) - 16} className="fill-foreground text-2xl font-bold">
                              {stats.total}
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 4} className="fill-muted-foreground">
                              séances ce mois-ci
                            </tspan>
                            <tspan x={viewBox.cx} y={(viewBox.cy || 0) + 48} className="fill-muted-foreground text-2xl">
                              {monthTotal.toFixed(0)}€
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
          </CardContent>
        </Card>

        </div>
        <div className="col-span-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="flex pl-8 justify-start">Patient</TableHead>
                <TableHead># séances</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead>Méthode</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthlySeances?.map((billing) => {
                return (
                  <TableRow key={billing.patientId} className="cursor-pointer">
                    <TableCell onClick={() => router.push(`/facturation/${billing.patientId}`)}>
                      <div className="flex gap-2 items-center">
                        <PersonStandingIcon size={20}/>
                        {billing.patientName}
                      </div>
                    </TableCell>
                    <TableCell>
                      {billing.sessionCount}
                    </TableCell>
                    <TableCell>
                      {billing.directPayment ?
                        "-" : <Switch onCheckedChange={(e) => setBillingState(billing.patientId, e.valueOf(), billing.patientName)}/>
                      }
                    </TableCell>
                    <TableCell>
                      {billing.directPayment ? "Paiement direct" : "Facturation"}
                    </TableCell>
                    <TableCell>
                      {billing.total}€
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
