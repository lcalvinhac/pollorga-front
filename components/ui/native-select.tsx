import * as React from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

interface NativeSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  /** Shown, greyed out, while `value` is empty. It cannot be picked back. */
  placeholder?: string
}

// A native <select> styled like SelectTrigger. Use it for long lists (days,
// years): the browser handles scrolling, keyboard and the phone's own picker,
// and the page around it is not hidden from assistive tech.
const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, placeholder, value, children, ...props }, ref) => (
    <div className={cn("relative", className)}>
      <select
        ref={ref}
        value={value}
        className={cn(
          "flex h-10 w-full appearance-none items-center rounded-md border border-input bg-white py-2 pl-3 pr-8 text-sm shadow-sm ring-offset-background focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          placeholder !== undefined && (value === undefined || value === "") && "text-muted-foreground"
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
