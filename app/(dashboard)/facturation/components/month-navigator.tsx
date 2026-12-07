import { Button } from "@/components/ui/button";
import { capitalize } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface MonthNavigatorProps {
  currentDate: { month: number; year: number };
  onChange: (date: { month: number; year: number }) => void;
}

export default function MonthNavigator({ currentDate, onChange }: MonthNavigatorProps) {
  const navigateMonth = (direction: 'prev' | 'next') => {
    let { month, year } = currentDate;

    if (direction === 'next') {
      month = month + 1;
      if (month > 12) {
        month = 1;
        year = year + 1;
      }
    } else {
      month = month - 1;
      if (month < 1) {
        month = 12;
        year = year - 1;
      }
    }

    onChange({ month, year });
  };

  return (
    <div className="flex items-center rounded-md border border-input bg-card">
        <Button variant="ghost" size="icon" onClick={() => navigateMonth('prev')} aria-label="Mois précédent" className="rounded-r-none">
            <ChevronLeft />
        </Button>
        <span className="min-w-[150px] text-center text-sm font-medium">
            {capitalize(new Date(currentDate.year, currentDate.month - 1).toLocaleString('fr-FR', { month: 'long', year: 'numeric' }))}
        </span>
        <Button variant="ghost" size="icon" onClick={() => navigateMonth('next')} aria-label="Mois suivant" className="rounded-l-none">
            <ChevronRight />
        </Button>
    </div>
  );
}