import { useId, useMemo, useState } from "react";
import { getDaysInMonth } from "date-fns";
import { NativeSelect } from "@/components/ui/native-select";
import { capitalize, parseLocalDate } from "@/lib/utils";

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
    /**
     * Called with `true` when some parts are picked but no full date is stored yet (day, month
     * or year missing, or a day that does not fit the month), and `false` once a full date is
     * stored. Lets a form tell an empty picker from a half-filled one.
     */
    onIncompleteChange?: (incomplete: boolean) => void;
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

// Keeps the options from inheriting the placeholder's grey.
const optionClass = "text-foreground";

/** Le jour existe dans le mois choisi (vrai tant que le jour ou le mois manque). */
const dayFits = ({ day, month, year }: DateParts): boolean =>
    day === undefined || month === undefined || day <= getDaysInMonth(new Date(year ?? LEAP_YEAR, month));

// The displayed date comes from `value`. When `value` is empty or cannot be
// parsed, the parts the user picks are shown from a draft instead, and kept there
// until day, month and year are all set: only then is `onChange` called. This
// avoids showing a date that was never stored.
// When a new month or year makes the day invalid (31 + avril), the day is shown
// empty and asked for again, and `onChange(null)` clears the stored date. The draft
// keeps the day, though: a native select fires `change` on each arrow key, so
// passing through février on the way from janvier to mars gives 31 mars back.
const DateSelect = ({ onChange, disabled, value, minYear, maxYear, labelledBy, onIncompleteChange }: DateSelectProps) => {
    const [draft, setDraft] = useState<DateParts>({});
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
    const showDayHint = !dayFits(parts);

    const handleDateChange = (selected: string, type: keyof DateParts) => {
        const next: DateParts = { ...parts };
        if (type === "day") next.day = parseInt(selected);
        if (type === "month") next.month = MONTHS.findIndex((m) => m === selected);
        if (type === "year") next.year = parseInt(selected);

        if (!dayFits(next)) {
            // Do not move the day to the end of the month: ask for it again.
            setDraft(next);
            if (valueParts) onChange(null);
            onIncompleteChange?.(true);
            return;
        }

        if (next.day === undefined || next.month === undefined || next.year === undefined) {
            setDraft(next);
            onIncompleteChange?.(true);
            return;
        }
        setDraft({});
        onChange(new Date(next.year, next.month, next.day));
        onIncompleteChange?.(false);
    };

    const selectedDay = showDayHint ? "" : parts.day?.toString() ?? "";
    const selectedMonth = parts.month !== undefined ? MONTHS[parts.month] ?? "" : "";
    const selectedYear = parts.year?.toString() ?? "";

    return (
        <div className="grid grid-cols-[4.5rem_1fr_5.5rem] gap-2" role="group" aria-labelledby={labelledBy}>
            <NativeSelect
                className="min-w-0"
                placeholder="Jour"
                value={selectedDay}
                disabled={disabled}
                onChange={(e) => handleDateChange(e.target.value, "day")}
                aria-label="Jour"
                aria-invalid={showDayHint || undefined}
                aria-describedby={showDayHint ? dayHintId : undefined}
            >
                {days.map((day) => (
                    <option key={day} value={day} className={optionClass}>{day}</option>
                ))}
            </NativeSelect>

            <NativeSelect
                className="min-w-0"
                placeholder="Mois"
                value={selectedMonth}
                disabled={disabled}
                onChange={(e) => handleDateChange(e.target.value, "month")}
                aria-label="Mois"
            >
                {MONTHS.map((month) => (
                    <option key={month} value={month} className={optionClass}>{capitalize(month)}</option>
                ))}
            </NativeSelect>

            <NativeSelect
                className="min-w-0"
                placeholder="Année"
                value={selectedYear}
                disabled={disabled}
                onChange={(e) => handleDateChange(e.target.value, "year")}
                aria-label="Année"
            >
                {years.map((year) => (
                    <option key={year} value={year} className={optionClass}>{year}</option>
                ))}
            </NativeSelect>

            {showDayHint && (
                <p id={dayHintId} className="col-span-full text-xs text-destructive">Choisissez le jour</p>
            )}
        </div>
    )
};

export default DateSelect;
