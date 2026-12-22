import Link from "next/link";
import { cn } from "@/lib/utils";

export interface SegmentedControlItem {
  href: string;
  label: string;
  current: boolean;
}

interface SegmentedControlProps {
  /** Nom accessible de la navigation, ex. « Vues des patients ». */
  label: string;
  items: readonly SegmentedControlItem[];
  className?: string;
}

/**
 * Bascule entre les vues d'une page (étape 36.1). Chaque segment est un lien : la vue vit dans
 * l'URL, survit à un rechargement, et « Précédent » revient à la vue d'avant.
 */
export function SegmentedControl({ label, items, className }: SegmentedControlProps) {
  return (
    <nav
      aria-label={label}
      className={cn("flex h-10 w-fit max-w-full rounded-md border border-input bg-card p-1", className)}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          className={cn(
            "inline-flex items-center whitespace-nowrap rounded-sm px-3 text-sm font-medium transition-colors duration-150 ease-out",
            item.current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
