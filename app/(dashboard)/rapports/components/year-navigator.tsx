import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface YearNavigatorProps {
  year: number;
  onChange: (year: number) => void;
}

/** Choix de l'année des rapports, sur le modèle du MonthNavigator de la facturation. */
export function YearNavigator({ year, onChange }: YearNavigatorProps) {
  return (
    <div className="flex items-center rounded-md border border-input bg-card">
      <Button variant="ghost" size="icon" onClick={() => onChange(year - 1)} aria-label="Année précédente" className="rounded-r-none">
        <ChevronLeft />
      </Button>
      <span className="min-w-[80px] flex-1 text-center text-sm font-medium tabular" aria-live="polite">
        {year}
      </span>
      <Button variant="ghost" size="icon" onClick={() => onChange(year + 1)} aria-label="Année suivante" className="rounded-l-none">
        <ChevronRight />
      </Button>
    </div>
  );
}
