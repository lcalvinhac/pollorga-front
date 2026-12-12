import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { seanceSplit } from "@/convex/lib/split";
import { useQuery } from "convex/react";
import { useMemo, useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import MonthNavigator from "./month-navigator";
import { cn, parseLocalDate } from "@/lib/utils";

type Seance = Doc<"seances">;

interface SeanceTableProps {
    patientId: Id<"patients">;
    selectedSeances: Seance[];
    setSelectedSeances: (seances: Seance[]) => void;
    initialDate?: string | null;
}

const SeanceRow = ({ seance, isSelected, onSelect }: {
    seance: Seance,
    isSelected: boolean,
    onSelect: () => void
}) => {
    const seanceDate = parseLocalDate(seance.date);

    return (
        <button
            type="button"
            aria-pressed={isSelected}
            className={cn(
                "flex h-11 w-full shrink-0 select-none items-center gap-3 rounded-lg border bg-card px-4 text-left text-sm",
                "transition-[border-color,background-color,transform] duration-150 hover:-translate-y-px hover:border-input",
                isSelected && "border-brand bg-brand-soft hover:border-brand",
                seance.isBilled && "text-muted-foreground"
            )}
            onClick={onSelect}
        >
            <span className={cn(
                "size-2 shrink-0 rounded-full",
                seance.type === "Bilan" ? "bg-brand" : "bg-gold"
            )} />
            <span className="font-medium">{seance.type}</span>
            {seance.isBilled && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Facturée</span>
            )}
            <span className="ml-auto flex gap-2 font-mono text-xs tabular">
                <span>{seanceDate.toLocaleDateString("fr-FR")}</span>
                <span className="text-muted-foreground">{seance.time}</span>
            </span>
        </button>
    );
};

const SeanceTable = ({
    patientId,
    selectedSeances,
    setSelectedSeances,
    initialDate
}: SeanceTableProps) => {
    const [currentDate, setCurrentDate] = useState(() => {
        const date = initialDate ? parseLocalDate(initialDate) : new Date();
        return {
            month: date.getMonth() + 1,
            year: date.getFullYear()
        };
    });

    useEffect(() => {
        setSelectedSeances([]);
    }, [currentDate, setSelectedSeances]);

    const seancesData = useQuery(api.seance.monthly_seance_by_patient_id, {
        id: patientId,
        month: currentDate.month,
        year: currentDate.year
    });



    const aggregatedSeances = useMemo(() => {
        if (!seancesData) return [];

        const byId = new Map<Id<"seances">, Seance>(seancesData.map(seance => [seance._id, seance]));
        const seanceMap = new Map<Id<"seances">, Seance>();

        seancesData.forEach(seance => {
            const split = seanceSplit(seance);
            if (split?.role === "part") return;

            const seanceObj: Seance = { ...seance };

            if (split?.role === "original") {
                const childSeance = byId.get(split.partId);
                // Présente aussi quand elle tombe un autre mois (ajoutée par la query).
                if (childSeance) {
                    seanceObj.duration = seance.duration + childSeance.duration;
                    // Date et heure de la moitié la plus tôt, prises ensemble.
                    const first = `${childSeance.date} ${childSeance.time}` < `${seance.date} ${seance.time}` ? childSeance : seance;
                    seanceObj.date = first.date;
                    seanceObj.time = first.time;
                }
            }

            seanceMap.set(seanceObj._id, seanceObj);
        });

        return Array.from(seanceMap.values());
    }, [seancesData]);

    const selectedIds = useMemo(() =>
        new Set(selectedSeances.map(seance => seance._id)),
        [selectedSeances]
    );

    const toggleSeanceSelect = (seance: Seance) => {
        setSelectedSeances(
            selectedIds.has(seance._id)
                ? selectedSeances.filter(s => s._id !== seance._id)
                : [...selectedSeances, seance].sort((a, b) => {
                    const dateComparison = a.date.localeCompare(b.date);
                    return dateComparison !== 0 ? dateComparison : a.time.localeCompare(b.time);
                })
        );
    };

    const now = new Date();
    const isCurrentMonth = currentDate.month === now.getMonth() + 1 && currentDate.year === now.getFullYear();

    const goToCurrentMonth = () => {
        const now = new Date();
        setCurrentDate({
            month: now.getMonth() + 1,
            year: now.getFullYear()
        })
    }


    return (
        <div className="flex flex-col h-full">
            <div className="flex items-center mb-4 justify-between w-full">
                <MonthNavigator currentDate={currentDate} onChange={setCurrentDate} />
                {!isCurrentMonth && (
                    <Button variant="outline" onClick={goToCurrentMonth}>
                        Mois actuel
                    </Button>
                )}
            </div>
            <div className={cn("flex flex-col gap-2", aggregatedSeances.length > 5 && "h-full overflow-auto")}>
                {!seancesData ? (
                    Array.from({ length: 5 }, (_, i) => (
                        <Skeleton key={i} className="h-11 w-full" />
                    ))
                ) : (
                    <>
                        {aggregatedSeances.map((seance) => (
                            <SeanceRow
                                key={seance._id}
                                seance={seance}
                                isSelected={selectedIds.has(seance._id)}
                                onSelect={() => toggleSeanceSelect(seance)}
                            />
                        ))}
                        {aggregatedSeances.length < 5 && (
                            Array.from({ length: 5 - aggregatedSeances.length }, (_, i) => (
                                <Skeleton key={i} className="h-11 w-full" />
                            ))
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default SeanceTable;