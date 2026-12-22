import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  /** A lucide icon, shown in a muted circle. Ignored when `illustration` is given. */
  icon?: LucideIcon;
  /** A picture (e.g. `<Image src="/note.svg" />`) in place of the icon. */
  illustration?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** A button or link, shown below the text. */
  action?: React.ReactNode;
  /** `page` fills the height of its parent (lists, not-found, error); `card` sits among other blocks of a page. */
  size?: "page" | "card";
  className?: string;
}

/** One empty state for every list, page and section: dashed card, icon, title, sentence, optional action. */
export const EmptyState = ({
  icon: Icon,
  illustration,
  title,
  description,
  action,
  size = "page",
  className,
}: EmptyStateProps) => (
  <div
    className={cn(
      "flex flex-col items-center justify-center rounded-xl border border-dashed bg-card text-center",
      size === "page" ? "h-full gap-4 p-12" : "gap-3 px-6 py-10",
      className,
    )}
  >
    {illustration ??
      (Icon && (
        <div
          className={cn(
            "flex items-center justify-center rounded-full bg-muted text-muted-foreground",
            size === "page" ? "size-12" : "size-10",
          )}
        >
          <Icon aria-hidden="true" className={size === "page" ? "size-6" : "size-5"} />
        </div>
      ))}
    <div className="flex max-w-sm flex-col gap-1">
      <h2 className={cn("font-semibold", size === "page" ? "text-xl" : "text-base")}>{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);
