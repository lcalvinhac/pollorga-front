import DateSelect from "@/components/date-select";
import TimePicker from "@/components/time-picker";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";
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
}: SeanceSlotFieldsProps) => (
  <div className={cn("grid grid-cols-2 gap-8", className)}>
    <div className="space-y-2">
      <Label className="text-xs font-normal">{dateLabel}</Label>
      <DateSelect
        value={date}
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
