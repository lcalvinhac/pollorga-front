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
    <div className="flex items-center gap-4">
        <Button variant="link" size="icon" onClick={() => navigateMonth('prev')}>
            <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[140px] text-center">
            {capitalize(new Date(currentDate.year, currentDate.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' }))}
        </span>
        <Button variant="link" size="icon" onClick={() => navigateMonth('next')}>
            <ChevronRight className="h-4 w-4" />
        </Button>
    </div>
  );
}