import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

interface NativeSelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "value" | "defaultValue" | "multiple" | "size"> {
  /** Always controlled; "" means nothing is chosen. */
  value: string
  /** Shown, greyed out, while `value` is "". The user cannot pick it back. */
  placeholder?: string
}

// A native <select> styled like SelectTrigger. Use it for long lists (patients,
// days, years): the browser handles scrolling, keyboard and the phone's own
// picker. An open Radix Select fails axe on such lists: its scrollable list is
// not focusable, and it hides <main> from assistive tech.
// `className` goes on the wrapping div (width, layout); `ref` and the other props
// go on the <select>. With a `placeholder`, give each <option> "text-foreground",
// or it may inherit the placeholder's grey.
const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, placeholder, value, children, ...props }, ref) => (
    <div className={cn("relative", className)}>
      <select
        ref={ref}
        value={value}
        className={cn(
          "flex h-10 w-full appearance-none items-center rounded-md border border-input bg-white py-2 pl-3 pr-8 text-sm shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          placeholder !== undefined && value === "" && "text-muted-foreground"
        )}
        {...props}
      >
        {placeholder !== undefined && (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50"
        aria-hidden="true"
      />
    </div>
  )
)
NativeSelect.displayName = "NativeSelect"

export { NativeSelect }
