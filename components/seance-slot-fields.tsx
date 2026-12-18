import DateSelect from "@/components/date-select";
import TimePicker from "@/components/time-picker";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";
import { useId } from "react";
import { cn, formatDate } from "@/lib/utils";

interface SeanceSlotFieldsProps {
  date?: string;
  time?: string;
  /** Date au format `YYYY-MM-DD` (locale), ou `undefined` si effacée. */
  onDateChange: (date: string | undefined) => void;
  onTimeChange: (time: string | undefined) => void;
  dateLabel?: string;
  timeLabel?: string;
  className?: string;
  /** Messages affichés sous la date et sous l'heure. */
  dateError?: string;
  timeError?: string;
}

/** Champs date + heure d'une séance, partagés par les modales de création, de déplacement et de scission. */
export const SeanceSlotFields = ({
  date,
  time,
  onDateChange,
  onTimeChange,
  dateLabel = "Date",
  timeLabel = "Heure",
  className,
  dateError,
  timeError,
}: SeanceSlotFieldsProps) => {
  const dateLabelId = useId();
  // Une séance se place autour de l'année en cours : l'an dernier à dans deux ans.
  // L'année d'une date déjà saisie reste proposée, même hors de cette plage.
  const currentYear = new Date().getFullYear();
  const valueYear = date ? Number(date.slice(0, 4)) : NaN;
  const minYear = Number.isFinite(valueYear) ? Math.min(currentYear - 1, valueYear) : currentYear - 1;
  const maxYear = Number.isFinite(valueYear) ? Math.max(currentYear + 2, valueYear) : currentYear + 2;
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="space-y-2">
        <Label id={dateLabelId} className="text-xs font-normal">{dateLabel}</Label>
        <DateSelect
          labelledBy={dateLabelId}
          value={date}
          minYear={minYear}
          maxYear={maxYear}
          onChange={(selected) => onDateChange(selected ? formatDate(selected) : undefined)}
        />
        <FieldError message={dateError} />
      </div>
      <div className="space-y-2">
        <Label className="text-xs font-normal">{timeLabel}</Label>
        <TimePicker value={time} onChange={(selected) => onTimeChange(selected || undefined)} />
        <FieldError message={timeError} />
      </div>
    </div>
  );
};
