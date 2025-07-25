"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PersonStandingIcon, TrendingUp } from "lucide-react";
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Label, PolarRadiusAxis, RadialBar, RadialBarChart } from "recharts";
import MonthNavigator from "./components/month-navigator";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/switch";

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
    label: "unbilledSeances",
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

  const stats = monthlySeances?.reduce(
    (acc, billing) => {
      acc.total += billing.sessionCount;
      acc.billed += (billing.sessionCount - billing.billableCount);
      acc.paid += billing.paidCount;
      return acc;
    },
    { total: 0, billed: 0, paid: 0 }
  ) ?? { total: 0, billed: 0, paid: 0 };

  const billingProgress = ((stats.billed / stats.total) * 100).toFixed(1);
  const paymentProgress = ((stats.paid / stats.billed) * 100).toFixed(1);
  const chartData = [{ unbilledSeances: stats.total - (stats.billed + stats.paid), billedSeances: stats.billed, payedSeances: stats.paid }]

  return (
    <div className="p-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold mb-6">Résumé de la facturation</h1>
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
        <div className="col-span-1">
        <Card className="flex flex-col">
          <CardHeader className="items-center pb-0">
            <CardTitle>Etat de la facturation</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 items-center pb-0">
            <ChartContainer config={chartConfig} className="mx-auto aspect-square w-full max-w-[250px]">
              <RadialBarChart data={chartData} startAngle={90} endAngle={-270} innerRadius={80} outerRadius={110}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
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
                  cornerRadius={5}
                  className="stroke-transparent stroke-2"
                />
                <RadialBar
                  dataKey="billedSeances"
                  fill="var(--color-billedSeances)"
                  stackId="a"
                  cornerRadius={5}
                  className="stroke-transparent stroke-2"
                />
                <RadialBar
                  dataKey="unbilledSeances"
                  stackId="a"
                  cornerRadius={5}
                  fill="var(--color-unbilledSeances)"
                  className="stroke-transparent stroke-2"
                />
              </RadialBarChart>
            </ChartContainer>
          </CardContent>
          <CardFooter className="flex-col gap-2 text-sm">
            <div className="flex items-center gap-2 font-medium leading-none">
              Trending up by 5.2% this month <TrendingUp className="h-4 w-4" />
            </div>
            <div className="leading-none text-muted-foreground">Showing total visitors for the last 6 months</div>
          </CardFooter>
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
              {monthlySeances?.map((billing) => (
                <TableRow key={billing.patientId} className="cursor-pointer">
                  <TableCell className="flex gap-2 items-center" onClick={() => router.push(`/facturation/${billing.patientId}`)}>
                    <div className="flex items-center gap-2 justify-start w-full">
                      <PersonStandingIcon size={20}/>
                      {billing.patientName}
                    </div>
                  </TableCell>
                  <TableCell>
                    {billing.sessionCount}
                  </TableCell>
                  <TableCell>
                    <Switch />
                  </TableCell>
                  <TableCell>
                    {billing.directPayment ? "Paiement direct" : "Facturation"}
                  </TableCell>
                  <TableCell>
                    {billing.total}€
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};
