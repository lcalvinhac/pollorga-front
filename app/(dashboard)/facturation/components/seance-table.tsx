import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { Check } from "lucide-react";
import { useMemo, useState, useEffect, useId } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import MonthNavigator from "./month-navigator";
import { cn, formatDateToFrLocale, parseLocalDate, toYearMonth } from "@/lib/utils";
import { compareSeanceDateTime } from "@/lib/seance";
import { useSeanceCategory } from "@/hooks/use-seance-category";
import { isBillableAttendance } from "@/convex/lib/attendance";
import { MISSED_SEANCE_LABEL } from "@/lib/billing";

type Seance = Doc<"seances">;

interface SeanceTableProps {
    patientId: Id<"patients">;
    selectedSeances: Seance[];
    setSelectedSeances: (seances: Seance[]) => void;
    initialDate?: string | null;
    /**
     * Réglage du praticien (étape F1.2) : facturer les absences non excusées.
     * `undefined` pendant le chargement du profil : elles ne sont pas sélectionnables.
     */
    billMissedSeances: boolean | undefined;
}

const SeanceRow = ({ seance, isSelected, isBillable, onSelect }: {
    seance: Seance,
    isSelected: boolean,
    /** Faux pour une séance annulée, ou une absence quand le praticien ne les facture pas. */
    isBillable: boolean,
    onSelect: () => void
}) => {
    const categoryOf = useSeanceCategory();

    return (
        <button
            type="button"
            aria-pressed={isSelected}
            disabled={!isBillable}
            className={cn(
                "flex h-11 w-full shrink-0 select-none items-center gap-3 rounded-lg border bg-card px-4 text-left text-sm",
                "transition-[border-color,background-color,transform] duration-150",
                isBillable ? "hover:-translate-y-px hover:border-foreground/20" : "cursor-not-allowed text-muted-foreground",
                isSelected && "border-brand bg-brand-soft hover:border-brand",
                seance.isBilled && "text-muted-foreground"
            )}
            onClick={onSelect}
        >
            {/* Case visuelle seulement (même rendu que Checkbox, qui est un <button> et ne peut pas
                être dans celui-ci) : l'état est porté par aria-pressed du bouton. */}
            {isBillable && (
                <span
                    aria-hidden
                    className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-sm border border-input bg-card",
                        isSelected && "border-primary bg-primary text-primary-foreground"
                    )}
                >
                    {isSelected && <Check className="size-4" />}
                </span>
            )}
            <span className={cn(
                "size-2 shrink-0 rounded-full",
                categoryOf(seance.type) === "bilan" ? "bg-brand" : "bg-primary"
            )} />
            <span className={cn("font-medium", seance.attendance === "cancelled" && "line-through")}>{seance.type}</span>
            {seance.isBilled && (
                <Badge variant="neutral">Facturée</Badge>
            )}
            {seance.attendance === "cancelled" && (
                <Badge variant="neutral">Annulée</Badge>
            )}
            {seance.attendance === "missed" && (
                <Badge variant="danger" title={isBillable ? undefined : "Non facturée : voir les paramètres"}>
                    {isBillable ? MISSED_SEANCE_LABEL : `${MISSED_SEANCE_LABEL}, non facturée`}
                </Badge>
            )}
            <span className="ml-auto flex gap-2 font-mono text-xs tabular">
                <span>{formatDateToFrLocale(seance.date)}</span>
                <span className="text-muted-foreground">{seance.time}</span>
            </span>
        </button>
    );
};

const SeanceTable = ({
    patientId,
    selectedSeances,
    setSelectedSeances,
    initialDate,
    billMissedSeances,
}: SeanceTableProps) => {
    const [currentDate, setCurrentDate] = useState(() =>
        toYearMonth(initialDate ? parseLocalDate(initialDate) : new Date())
    );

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
            const split = seance.split;
            if (split?.role === "part") return;

            const seanceObj: Seance = { ...seance };

            if (split?.role === "original") {
                const childSeance = byId.get(split.partId);
                // Présente aussi quand elle tombe un autre mois (ajoutée par la query).
                if (childSeance) {
                    seanceObj.duration = seance.duration + childSeance.duration;
                    // Date et heure de la moitié la plus tôt, prises ensemble.
                    const first = compareSeanceDateTime(childSeance, seance) < 0 ? childSeance : seance;
                    seanceObj.date = first.date;
                    seanceObj.time = first.time;
                }
            }

            seanceMap.set(seanceObj._id, seanceObj);
        });

        return Array.from(seanceMap.values());
    }, [seancesData]);

    // Séances qu'on peut mettre sur une facture : même règle que get_monthly_billing et /api/generate-invoice.
    const billableSeances = useMemo(
        () => aggregatedSeances.filter((seance) => isBillableAttendance(seance.attendance, billMissedSeances === true)),
        [aggregatedSeances, billMissedSeances],
    );
    const billableIds = useMemo(() => new Set(billableSeances.map((seance) => seance._id)), [billableSeances]);

    // Une séance annulée ou une absence devenue non facturable (agenda, paramètres) quitte la sélection.
    useEffect(() => {
        if (billMissedSeances === undefined || !seancesData) return;
        if (selectedSeances.some((seance) => !billableIds.has(seance._id))) {
            setSelectedSeances(selectedSeances.filter((seance) => billableIds.has(seance._id)));
        }
    }, [billableIds, billMissedSeances, seancesData, selectedSeances, setSelectedSeances]);

    const selectedIds = useMemo(() =>
        new Set(selectedSeances.map(seance => seance._id)),
        [selectedSeances]
    );

    const toggleSeanceSelect = (seance: Seance) => {
        setSelectedSeances(
            selectedIds.has(seance._id)
                ? selectedSeances.filter(s => s._id !== seance._id)
                : [...selectedSeances, seance].sort(compareSeanceDateTime)
        );
    };

    // Coché quand toutes les séances du mois sont sélectionnées : décocher vide la sélection,
    // cocher (même avec une sélection partielle) sélectionne tout le mois.
    const selectAllId = useId();
    const allSelected = billableSeances.length > 0 && billableSeances.every(seance => selectedIds.has(seance._id));

    const toggleSelectAll = () => {
        setSelectedSeances(allSelected ? [] : [...billableSeances].sort(compareSeanceDateTime));
    };

    const thisMonth = toYearMonth();
    const isCurrentMonth = currentDate.month === thisMonth.month && currentDate.year === thisMonth.year;

    const goToCurrentMonth = () => setCurrentDate(toYearMonth());


    return (
        <div className="flex flex-col h-full">
            <div className="flex w-full flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-4">
                    <MonthNavigator currentDate={currentDate} onChange={setCurrentDate} />
                    <div className="flex items-center gap-2">
                        <Checkbox
                            id={selectAllId}
                            checked={allSelected}
                            disabled={billableSeances.length === 0}
                            onCheckedChange={toggleSelectAll}
                        />
                        <Label htmlFor={selectAllId} className="font-normal">
                            Tout sélectionner
                        </Label>
                    </div>
                </div>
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
                ) : aggregatedSeances.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">Aucune séance ce mois-ci.</p>
                ) : (
                    aggregatedSeances.map((seance) => (
                        <SeanceRow
                            key={seance._id}
                            seance={seance}
                            isSelected={selectedIds.has(seance._id)}
                            isBillable={billableIds.has(seance._id)}
                            onSelect={() => toggleSeanceSelect(seance)}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default SeanceTable;