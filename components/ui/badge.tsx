import * as React from "react"
import { Slot, Slottable } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// One meaning per colour: info = in progress, warning = waiting for the
// practitioner, success = done, danger = late, neutral = nothing to do.
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        info: "text-brand bg-brand-soft",
        warning: "text-gold-foreground bg-gold-soft",
        success: "text-success bg-success-soft",
        danger: "text-destructive bg-destructive-soft",
        neutral: "text-foreground/80 bg-muted",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

const dotVariants = cva("size-1.5 shrink-0 rounded-full", {
  variants: {
    variant: {
      info: "bg-brand",
      warning: "bg-gold",
      success: "bg-success",
      danger: "bg-destructive",
      neutral: "bg-muted-foreground",
    },
  },
  defaultVariants: {
    variant: "neutral",
  },
})

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
  asChild?: boolean
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant, dot = false, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "span"
    return (
      <Comp
        className={cn(badgeVariants({ variant }), className)}
        ref={ref}
        {...props}
      >
        {dot && <span aria-hidden="true" className={dotVariants({ variant })} />}
        <Slottable>{children}</Slottable>
      </Comp>
    )
  }
)
Badge.displayName = "Badge"

export { Badge, badgeVariants }
