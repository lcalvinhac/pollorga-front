"use client";

import { useQuery } from "convex/react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { computeBillingStats } from "@/lib/billing";
import { compareSeanceDateTime } from "@/lib/seance";
import { useSeanceCategory } from "@/hooks/use-seance-category";
import { cn, formatDate } from "@/lib/utils";

const formatBillingCount = (count: number) => {
  if (count === 0) return "Aucune séance à facturer ce mois-ci";
  return `${count} séance${count > 1 ? "s" : ""} à facturer ce mois-ci`;
};

/**
 * La journée en un coup d'œil : les séances du jour, dans l'ordre, et ce qui reste à facturer
 * ce mois-ci. Composant client : « aujourd'hui » est le jour local du navigateur.
 */
const TodayOverview = () => {
  const today = formatDate(new Date());

  const seances = useQuery(api.agenda.week, { from: today, to: today });
  const monthlyBilling = useQuery(api.seance.get_monthly_billing, { today });
  const categoryOf = useSeanceCategory();

  const sortedSeances = seances ? [...seances].sort(compareSeanceDateTime) : undefined;
  const toBill = monthlyBilling ? computeBillingStats(monthlyBilling).toBill : undefined;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="flex flex-col gap-3 p-5 lg:col-span-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Aujourd&apos;hui</h2>
          <Link
            href={`/agenda?date=${today}`}
            className="flex items-center gap-1 text-sm font-medium text-brand hover:underline"
          >
            Voir l&apos;agenda
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {sortedSeances === undefined ? (
          <div className="flex flex-col gap-2" aria-busy="true">
            <span className="sr-only">Chargement des séances du jour…</span>
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-11 rounded-lg" />
          </div>
        ) : sortedSeances.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune séance aujourd&apos;hui</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {sortedSeances.map((seance) => {
              const patientName = seance.patient
                ? `${seance.patient.firstName} ${seance.patient.lastName}`
                : "Patient introuvable";
              return (
                <li key={seance._id}>
                  <Link
                    href={`/agenda?date=${today}`}
                    className="flex min-h-11 items-center gap-3 rounded-lg border bg-card px-4 py-2 text-sm transition-colors duration-150 ease-out hover:border-foreground/20 hover:bg-accent"
                  >
                    <span className="font-mono text-xs tabular">{seance.time}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        categoryOf(seance.type) === "bilan" ? "bg-brand" : "bg-gold"
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">{patientName}</span>
                    <span className="shrink-0 text-muted-foreground">{seance.type}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-3 p-5">
        <h2 className="text-base font-semibold">Facturation</h2>
        {toBill === undefined ? (
          <div aria-busy="true">
            <span className="sr-only">Chargement de la facturation…</span>
            <Skeleton className="h-5 w-56" />
          </div>
        ) : (
          <Link
            href="/facturation"
            className="group flex items-center gap-1.5 text-sm font-medium text-brand"
          >
            <span className="group-hover:underline">{formatBillingCount(toBill)}</span>
            <ArrowRight className="size-4 shrink-0 transition-transform duration-150 ease-out group-hover:translate-x-0.5" />
          </Link>
        )}
      </Card>
    </div>
  );
};

export default TodayOverview;
