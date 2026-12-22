"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { isNavActive, menuData } from "./user-menu";

/** « Paramètres » comes last: on desktop it sits apart at the bottom of the sidebar. */
const NAV_ITEMS = [...menuData, { label: "Paramètres", href: "/settings", icon: SettingsIcon }];

/**
 * Bottom navigation below lg, where the sidebar is hidden: six labelled links, « Paramètres »
 * included (step 35.2). The Clerk account menu lives in the « Compte » section of the settings.
 * min-w-14 and px-0.5 keep the six labels on one line inside a 375 px screen; py-1, the icon,
 * the gap and the label give each link 48 px of height.
 */
const MobileNav = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className="lg:hidden print:hidden fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-border bg-card"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const isActive = isNavActive(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-w-14 flex-col items-center gap-1 rounded-md px-0.5 py-1 text-xs font-medium transition-colors",
              isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="size-5 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};

export default MobileNav;
