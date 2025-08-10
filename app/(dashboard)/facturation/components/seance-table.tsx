import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useMemo, useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import MonthNavigator from "./month-navigator";

export interface Seance {
    id: string;
    date: string;
    time: string;
    duration: string;
    type: string;
    isBilled: boolean;
    isPayed: boolean;
};

interface SeanceTableProps {
    patientId: string;
    selectedSeances: Seance[];
    setSelectedSeances: (seances: Seance[]) => void;
    initialDate?: string | null;
}

const SeanceRow = ({ seance, isSelected, onSelect }: {
    seance: Seance,
    isSelected: boolean,
    onSelect: () => void
}) => {
    const seanceDate = new Date(seance.date);

    return (
        <div
            className={`
                h-10 flex px-4 py-2 gap-2 rounded-lg cursor-pointer w-full hover:opacity-70 select-none
                ${seance.type === "Bilan" ? "bg-secondary" : "bg-background"}
                ${isSelected ? "border-2 border-red-400": ""}
                ${seance.isBilled ? "opacity-50 hover:opacity-50" : ""}
            `}
            onClick={onSelect}
        >
            <div className="flex items-center justify-between w-full text-white">
                <span className="font-black text-sm">{seance.type}</span>
                <div className="flex gap-1 text-sm">
                    <span className="font-sans font-inter">
                        {seanceDate.toLocaleDateString()}
                    </span>
                    <span>-</span>
                    <span className="font-light">{seance.time}</span>
                </div>
            </div>
        </div>
    );
};

const SeanceTable = ({
    patientId,
    selectedSeances,
    setSelectedSeances,
    initialDate
}: SeanceTableProps) => {
    const [currentDate, setCurrentDate] = useState(() => {
        const date = initialDate ? new Date(initialDate) : new Date();
        return {
            month: date.getMonth() + 1,
            year: date.getFullYear()
        };
    });

    useEffect(() => {
        setSelectedSeances([]);
    }, [currentDate, setSelectedSeances]);

    const seancesData = useQuery(api.seance.monthly_seance_by_patient_id, {
        id: patientId as Id<"patients">,
        month: currentDate.month,
        year: currentDate.year
    });



    const aggregatedSeances = useMemo(() => {
        if (!seancesData) return [];

        const seanceMap = new Map();

        seancesData.forEach(seance => {
            if (seance.parentSeanceId) return;

            const seanceObj = { id: seance._id, ...seance };

            if (seance.isSplitted && seance.childSeanceId) {
                const childSeance = seancesData.find(s => s._id === seance.childSeanceId);
                if (childSeance) {
                    seanceObj.duration = (parseInt(seance.duration) +
                        parseInt(childSeance.duration)).toString();
                    seanceObj.date = [seance.date, childSeance.date].sort()[0];
                    seanceObj.time = [seance.time, childSeance.time].sort()[0];
                }
            }

            seanceMap.set(seanceObj.id, seanceObj);
        });

        return Array.from(seanceMap.values());
    }, [seancesData]);

    const selectedIds = useMemo(() =>
        new Set(selectedSeances.map(seance => seance.id)),
        [selectedSeances]
    );

    const toggleSeanceSelect = (seance: Seance) => {
        setSelectedSeances(
            selectedIds.has(seance.id)
                ? selectedSeances.filter(s => s.id !== seance.id)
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
                    <Button variant="default" onClick={goToCurrentMonth} className="w-[120px]">
                        Mois actuel
                    </Button>
                )}
            </div>
            <div className={`flex flex-col gap-3 ${aggregatedSeances.length > 5 ? 'h-full overflow-auto' : ''}`}>
                {!seancesData ? (
                    [...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="w-full" />
                    ))
                ) : (
                    <>
                        {aggregatedSeances.map((seance) => (
                            <SeanceRow
                                key={seance.id}
                                seance={seance}
                                isSelected={selectedIds.has(seance.id)}
                                onSelect={() => toggleSeanceSelect(seance)}
                            />
                        ))}
                        {aggregatedSeances.length < 5 && (
                            [...Array(5 - aggregatedSeances.length)].map((_, i) => (
                                <Skeleton key={i} className="w-full" />
                            ))
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default SeanceTable;