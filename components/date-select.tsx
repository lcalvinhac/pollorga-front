import { useState, useEffect, useMemo } from "react";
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

const DateSelect = ({ onChange, disabled, value }: DateSelectProps) => {
    const currentDate = useMemo(() => value ? new Date(value) : new Date(), [value]);
    const [internalDate, setInternalDate] = useState(currentDate);

    useEffect(() => {
        setInternalDate(currentDate)
    }, [currentDate]);

    const days: string[] = Array.from({ length: 31 }, (_, i) => (i + 1).toString());
    const currentYear = new Date().getFullYear();
    const years: string[] = Array.from({ length: currentYear - 1970 + 1 }, (_, i) => (1970 + i).toString()).reverse();

    const getMonths = (locale: string): string[] => {
        const year = new Date().getFullYear();
        const monthList = [...Array(12).keys()];

        const formatter = new Intl.DateTimeFormat(locale, {
            month: "long"
        });

        return monthList.map((monthIndex) => formatter.format(new Date(year, monthIndex)));
    }

    const selectedDay = internalDate.getDate().toString();
    const selectedMonth = getMonths("fr")[internalDate.getMonth()];
    const selectedYear = internalDate.getFullYear().toString();


    const handleDateChange = (value: string, type: 'day' | 'month' | 'year') => {
        let day = internalDate.getDate();
        let month = internalDate.getMonth();
        let year = internalDate.getFullYear();

        if (type === 'day') day = parseInt(value);
        if (type === 'month') month = getMonths("fr").findIndex(m => m === value);
        if (type === 'year') year = parseInt(value);

        const newDate = new Date(year, month, day);
        setInternalDate(newDate);
        onChange(newDate);
    };

    return (
        <div className="flex gap-2">
            <Select value={selectedDay} disabled={disabled} onValueChange={(value) => handleDateChange(value, 'day')}>
                <SelectTrigger className="w-16">
                    {selectedDay}
                </SelectTrigger>
                <SelectContent>
                    {days.map((day) => (
                        <SelectItem key={day} value={day}>{day}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select value={selectedMonth} disabled={disabled} onValueChange={(value) => handleDateChange(value, 'month')}>
                <SelectTrigger className="w-32">
                    {selectedMonth}
                </SelectTrigger>
                <SelectContent>
                    {getMonths("fr").map((month) => (
                        <SelectItem key={month} value={month}>{month.charAt(0).toUpperCase() + month.slice(1)}</SelectItem>
                    ))}
                </SelectContent>
            </Select>

            <Select value={selectedYear} disabled={disabled} onValueChange={(value) => handleDateChange(value, 'year')}>
                <SelectTrigger className="w-32">
                    {selectedYear}
                </SelectTrigger>
                <SelectContent>
                    {years.map((year) => (
                        <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    )
};

export default DateSelect;