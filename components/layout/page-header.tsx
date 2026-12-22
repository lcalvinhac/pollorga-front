import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: React.ReactNode;
  /** Shown next to the title, on the same line (e.g. the agenda's arrows on a phone). */
  titleAside?: React.ReactNode;
  description?: React.ReactNode;
  /** Pass the controls as direct children (a fragment, not a wrapper): below sm they share the full width. */
  actions?: React.ReactNode;
  className?: string;
}

/** One header for every dashboard page: same height, same edges, actions on the right. */
export const PageHeader = ({ title, titleAside, description, actions, className }: PageHeaderProps) => (
  <header className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {titleAside}
      </div>
      {description && <div className="text-sm text-muted-foreground">{description}</div>}
    </div>
    {actions && (
      // Below sm, the toolbar takes the full width and each control grows to fill its row,
      // so controls on a phone line up instead of stacking at uneven widths.
      <div className="flex w-full flex-wrap items-center gap-3 *:flex-1 sm:w-auto sm:*:flex-none">
        {actions}
      </div>
    )}
  </header>
);
