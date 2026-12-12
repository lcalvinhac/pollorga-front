import { useState } from "react";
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
}

interface DateParts {
    day?: number;
    month?: number;
    year?: number;
}

const DAYS: string[] = Array.from({ length: 31 }, (_, i) => (i + 1).toString());

const MONTHS: string[] = (() => {
    const formatter = new Intl.DateTimeFormat("fr", { month: "long" });
    const year = new Date().getFullYear();
    return Array.from({ length: 12 }, (_, monthIndex) => formatter.format(new Date(year, monthIndex)));
})();

const CURRENT_YEAR = new Date().getFullYear();
const YEARS: string[] = Array.from(
    { length: CURRENT_YEAR - 1970 + 1 },
    (_, i) => (1970 + i).toString()
).reverse();

const partsFromValue = (value: string | undefined): DateParts | null => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return { day: date.getDate(), month: date.getMonth(), year: date.getFullYear() };
};

const placeholderClass = "text-muted-foreground";

// The displayed date comes from `value`. When `value` is empty, nothing is shown
// and the parts the user picks are kept as a draft until day, month and year are
// all set: only then is `onChange` called. This avoids showing a date that was
// never stored.
const DateSelect = ({ onChange, disabled, value }: DateSelectProps) => {
    const [draft, setDraft] = useState<DateParts>({});

    const parts = partsFromValue(value) ?? draft;

    const handleDateChange = (selected: string, type: keyof DateParts) => {
        const next: DateParts = { ...parts };
        if (type === "day") next.day = parseInt(selected);
        if (type === "month") next.month = MONTHS.findIndex((m) => m === selected);
        if (type === "year") next.year = parseInt(selected);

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
        <div className="flex gap-2">
            <Select value={selectedDay} disabled={disabled} onValueChange={(v) => handleDateChange(v, "day")}>
                <SelectTrigger className="w-16">
                    {selectedDay || <span className={placeholderClass}>Jour</span>}
                </SelectTrigger>
                <SelectContent>
                    {DAYS.map((day) => (
                        <SelectItem key={day} value={day}>{day}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select value={selectedMonth} disabled={disabled} onValueChange={(v) => handleDateChange(v, "month")}>
                <SelectTrigger className="w-32">
                    {selectedMonth || <span className={placeholderClass}>Mois</span>}
                </SelectTrigger>
                <SelectContent>
                    {MONTHS.map((month) => (
                        <SelectItem key={month} value={month}>{month.charAt(0).toUpperCase() + month.slice(1)}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select value={selectedYear} disabled={disabled} onValueChange={(v) => handleDateChange(v, "year")}>
                <SelectTrigger className="w-32">
                    {selectedYear || <span className={placeholderClass}>Année</span>}
                </SelectTrigger>
                <SelectContent>
                    {YEARS.map((year) => (
                        <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
};

export default DateSelect;
