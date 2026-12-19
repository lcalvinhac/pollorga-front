"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, type TooltipProps } from "recharts";
import type { ChartConfig } from "@/components/ui/chart";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { formatEuros } from "@/lib/billing";
import { cn } from "@/lib/utils";

export interface RevenueMonth {
  month: number;
  billed: number;
  collected: number;
}

// Deux séries validées par le script du skill dataviz sur la carte blanche : séparation CVD et
// vision normale suffisantes ; l'or est sous 3:1, compensé par la légende et le tableau des mois.
const chartConfig = {
  billed: { label: "Facturé", color: "hsl(var(--chart-1))" },
  collected: { label: "Encaissé", color: "hsl(var(--chart-2))" },
} satisfies ChartConfig;

const LEGEND_DOT_CLASS: Record<keyof typeof chartConfig, string> = {
  billed: "bg-chart-1",
  collected: "bg-chart-2",
};

const SERIES = ["billed", "collected"] as const;

export const monthShortLabel = (month: number) =>
  new Date(2000, month - 1, 1).toLocaleString("fr-FR", { month: "short" });

const monthLongLabel = (month: number, year: number) =>
  new Date(year, month - 1, 1).toLocaleString("fr-FR", { month: "long", year: "numeric" });

/** Graduation de l'axe : « 1,2 k€ » au-delà de 1 000 €. */
const formatAxisEuros = (value: number) =>
  value >= 1000
    ? `${(value / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} k€`
    : `${value.toLocaleString("fr-FR")} €`;

function RevenueTooltip({ active, payload, year }: TooltipProps<number, string> & { year: number }) {
  const row = payload?.[0]?.payload as RevenueMonth | undefined;
  if (!active || !row) return null;
  return (
    <div className="grid min-w-[10rem] gap-1.5 rounded-lg border border-border/50 bg-card px-2.5 py-1.5 text-xs shadow-lift">
      <div className="font-medium first-letter:uppercase">{monthLongLabel(row.month, year)}</div>
      {SERIES.map((key) => (
        <div key={key} className="flex items-center gap-2">
          <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[2px]", LEGEND_DOT_CLASS[key])} />
          <span className="text-muted-foreground">{chartConfig[key].label}</span>
          <span className="ml-auto font-medium text-foreground tabular">{formatEuros(row[key])}</span>
        </div>
      ))}
    </div>
  );
}

/**
 * Facturé et encaissé par mois (étape F3.3) : barres groupées sur un seul axe en euros. Le
 * tableau des mois, sous le graphique, en donne les valeurs exactes.
 */
export function RevenueChart({ months, year }: { months: readonly RevenueMonth[]; year: number }) {
  const label = `Facturé et encaissé par mois en ${year}. ${months
    .map((m) => `${monthShortLabel(m.month)} : facturé ${formatEuros(m.billed)}, encaissé ${formatEuros(m.collected)}`)
    .join(" ; ")}`;

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-wrap items-center gap-4 text-sm">
        {SERIES.map((key) => (
          <li key={key} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[2px]", LEGEND_DOT_CLASS[key])} />
            <span className="text-muted-foreground">{chartConfig[key].label}</span>
          </li>
        ))}
      </ul>
      <ChartContainer config={chartConfig} role="img" aria-label={label} className="aspect-auto h-72 w-full">
        <BarChart data={[...months]} barGap={2} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickFormatter={monthShortLabel} tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis tickFormatter={formatAxisEuros} tickLine={false} axisLine={false} width={56} />
          <ChartTooltip cursor={{ className: "fill-muted" }} content={<RevenueTooltip year={year} />} />
          <Bar dataKey="billed" fill="var(--color-billed)" radius={[4, 4, 0, 0]} maxBarSize={20} />
          <Bar dataKey="collected" fill="var(--color-collected)" radius={[4, 4, 0, 0]} maxBarSize={20} />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
