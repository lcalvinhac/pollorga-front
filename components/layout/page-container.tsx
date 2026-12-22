import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: React.ReactNode;
  /** Fills the height of the content column (Agenda, Patients): the page scrolls inside its own boxes. */
  fill?: boolean;
  className?: string;
}

/** One container for every dashboard page: same width, same side padding, same gap between blocks. */
export const PageContainer = ({ children, fill = false, className }: PageContainerProps) => (
  <div
    className={cn(
      "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 md:p-8",
      fill && "h-full min-h-0",
      className,
    )}
  >
    {children}
  </div>
);
