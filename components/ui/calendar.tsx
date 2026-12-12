"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { format } from "date-fns"
// The project's date-fns v3 locale, for our own format() below. The
// react-day-picker `fr` locale wraps its nested date-fns v4 and adds French
// aria labels.
import { fr as frDateFns } from "date-fns/locale"
import { DayPicker } from "react-day-picker"
import { fr } from "react-day-picker/locale"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      locale={fr}
      showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      // react-day-picker v9 puts the modifier classes (selected, today,
      // outside...) and the aria-selected / data-* attributes on the grid cell
      // (`day`, a <td>). The clickable <button> is `day_button` and only exists
      // when the calendar is interactive (`mode` or `onDayClick`). Styles that
      // must change the button itself (selected, today, range_middle) target it
      // with `[&>button]`; the others style the cell, and the button inherits
      // its text colour.
      // The nav is the first child of `months`, before the months themselves:
      // `months` uses gap, not space-*, so the nav does not offset the first
      // month.
      classNames={{
        months: "relative flex flex-col gap-4 sm:flex-row",
        month: "space-y-4",
        month_caption: "flex h-7 items-center justify-center",
        caption_label: "text-sm font-medium",
        nav: "absolute inset-x-0 top-0 z-10 flex items-center justify-between",
        button_previous: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        ),
        button_next: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100"
        ),
        month_grid: "w-full border-collapse space-y-1",
        weekdays: "flex",
        weekday:
          "text-muted-foreground rounded-md w-8 font-normal text-[0.8rem]",
        week: "flex w-full mt-2",
        day: cn(
          "relative p-0 text-center text-sm focus-within:relative focus-within:z-20",
          props.mode === "range" ? "first:rounded-l-md last:rounded-r-md" : "rounded-md"
        ),
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          "h-8 w-8 p-0 font-normal"
        ),
        range_start: "rounded-l-md bg-accent",
        range_end: "rounded-r-md bg-accent",
        range_middle:
          "rounded-none bg-accent [&>button]:!bg-transparent [&>button]:!text-accent-foreground",
        selected:
          "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:hover:bg-primary [&>button]:hover:text-primary-foreground [&>button]:focus:bg-primary [&>button]:focus:text-primary-foreground",
        today:
          "[&>button]:font-semibold [&:not([aria-selected])>button]:text-brand",
        outside:
          "text-muted-foreground aria-selected:bg-accent/50 aria-selected:text-muted-foreground",
        disabled: "text-muted-foreground",
        hidden: "invisible",
        ...classNames,
      }}
      formatters={{
        formatCaption: (month: Date) => {
          const formatted = format(month, "LLLL yyyy", { locale: frDateFns });
          return formatted.charAt(0).toUpperCase() + formatted.slice(1);
        },
      }}
      components={{
        Chevron: ({ orientation, className }) => {
          const Icon = orientation === "left" ? ChevronLeft : ChevronRight
          return <Icon className={cn("h-4 w-4", className)} />
        },
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
