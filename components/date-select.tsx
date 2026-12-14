import { useId, useMemo, useState } from "react";
import { getDaysInMonth } from "date-fns";
import { capitalize, parseLocalDate } from "@/lib/utils";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
} from "./ui/select";

interface DateSelectProps {
    onChange: (date: Date | null) => void;
    disabled?: boolean;
    value?: string;
    /** First year offered (default 1970). */
    minYear?: number;
    /** Last year offered (default: current year + 2, so séances can be booked ahead). */
    maxYear?: number;
    /** Id of the visible label naming the whole date (e.g. "Date de naissance"). */
    labelledBy?: string;
}

interface DateParts {
    day?: number;
    month?: number;
    year?: number;
}

// Une année bissextile quand l'année n'est pas encore choisie : le 29 février reste proposé.
const LEAP_YEAR = 2000;

/** Jours du mois choisi (31 tant que le mois n'est pas choisi). */
const dayRange = (month: number | undefined, year: number | undefined): string[] => {
    const count = month === undefined ? 31 : getDaysInMonth(new Date(year ?? LEAP_YEAR, month));
    return Array.from({ length: count }, (_, i) => (i + 1).toString());
};

const MONTHS: string[] = (() => {
    const formatter = new Intl.DateTimeFormat("fr", { month: "long" });
    const year = new Date().getFullYear();
    return Array.from({ length: 12 }, (_, monthIndex) => formatter.format(new Date(year, monthIndex)));
})();

const DEFAULT_MIN_YEAR = 1970;
const DEFAULT_YEARS_AHEAD = 2;

const yearRange = (minYear: number, maxYear: number): string[] =>
    Array.from({ length: Math.max(maxYear - minYear + 1, 0) }, (_, i) => (maxYear - i).toString());

const partsFromValue = (value: string | undefined): DateParts | null => {
    if (!value) return null;
    const date = parseLocalDate(value);
    if (Number.isNaN(date.getTime())) return null;
    return { day: date.getDate(), month: date.getMonth(), year: date.getFullYear() };
};

const placeholderClass = "text-muted-foreground";

// The displayed date comes from `value`. When `value` is empty or cannot be
// parsed, the parts the user picks are shown from a draft instead, and kept there
// until day, month and year are all set: only then is `onChange` called. This
// avoids showing a date that was never stored.
// When a new month or year makes the day invalid (31 + avril), the day is cleared
// and asked for again, and `onChange(null)` clears the stored date.
const DateSelect = ({ onChange, disabled, value, minYear, maxYear, labelledBy }: DateSelectProps) => {
    const [draft, setDraft] = useState<DateParts>({});
    const [dayCleared, setDayCleared] = useState(false);
    const dayHintId = useId();

    // Computed on render (not at module load) so a tab left open over New Year
    // still offers the new year.
    const currentYear = new Date().getFullYear();
    const firstYear = minYear ?? DEFAULT_MIN_YEAR;
    const lastYear = maxYear ?? currentYear + DEFAULT_YEARS_AHEAD;
    const years = useMemo(() => yearRange(firstYear, lastYear), [firstYear, lastYear]);

    const valueParts = partsFromValue(value);
    const parts = valueParts ?? draft;
    const days = dayRange(parts.month, parts.year);
    const showDayHint = dayCleared && !valueParts && parts.day === undefined;

    const handleDateChange = (selected: string, type: keyof DateParts) => {
        const next: DateParts = { ...parts };
        if (type === "day") next.day = parseInt(selected);
        if (type === "month") next.month = MONTHS.findIndex((m) => m === selected);
        if (type === "year") next.year = parseInt(selected);
        setDayCleared(false);

        if (next.day !== undefined && next.month !== undefined
            && next.day > getDaysInMonth(new Date(next.year ?? LEAP_YEAR, next.month))) {
            // Do not move the day to the end of the month: ask for it again.
            next.day = undefined;
            setDayCleared(true);
            setDraft(next);
            if (valueParts) onChange(null);
            return;
        }

        if (next.day === undefined || next.month === undefined || next.year === undefined) {
            setDraft(next);
            return;
        }
        setDraft({});
        onChange(new Date(next.year, next.month, next.day));
    };

    const selectedDay = parts.day?.toString() ?? "";
    const selectedMonth = parts.month !== undefined ? MONTHS[parts.month] ?? "" : "";
    const selectedYear = parts.year?.toString() ?? "";

    return (
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby={labelledBy}>
            <Select value={selectedDay} disabled={disabled} onValueChange={(v) => handleDateChange(v, "day")}>
                <SelectTrigger
                    className="w-20 shrink-0"
                    aria-label="Jour"
                    aria-invalid={showDayHint || undefined}
                    aria-describedby={showDayHint ? dayHintId : undefined}
                >
                    {selectedDay || <span className={placeholderClass}>Jour</span>}
                </SelectTrigger>
                <SelectContent>
                    {days.map((day) => (
                        <SelectItem key={day} value={day}>{day}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select value={selectedMonth} disabled={disabled} onValueChange={(v) => handleDateChange(v, "month")}>
                <SelectTrigger className="w-32 shrink-0" aria-label="Mois">
                    {selectedMonth ? capitalize(selectedMonth) : <span className={placeholderClass}>Mois</span>}
                </SelectTrigger>
                <SelectContent>
                    {MONTHS.map((month) => (
                        <SelectItem key={month} value={month}>{capitalize(month)}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select value={selectedYear} disabled={disabled} onValueChange={(v) => handleDateChange(v, "year")}>
                <SelectTrigger className="w-32 shrink-0" aria-label="Année">
                    {selectedYear || <span className={placeholderClass}>Année</span>}
                </SelectTrigger>
                <SelectContent>
                    {years.map((year) => (
                        <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {showDayHint && (
                <p id={dayHintId} className="w-full text-xs text-destructive">Choisissez le jour</p>
            )}
        </div>
    )
};

export default DateSelect;
