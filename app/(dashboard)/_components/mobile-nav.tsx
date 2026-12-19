"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { SettingsIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { isNavActive, menuData } from "./user-menu";

/**
 * Bottom navigation below lg, where the sidebar is hidden. Five links plus the user button:
 * min-w-14 and px-1 keep the six items inside a 375 px screen (« Rapports », step F3.3).
 */
const MobileNav = () => {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigation principale"
      className="lg:hidden print:hidden fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-border bg-card"
    >
      {menuData.map(({ href, label, icon: Icon }) => {
        const isActive = isNavActive(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex min-w-14 flex-col items-center gap-1 rounded-md px-1 py-1 text-xs font-medium transition-colors",
              isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <Icon className="size-5 shrink-0" />
            {label}
          </Link>
        );
      })}
      <div className="flex min-w-14 justify-center">
        <UserButton>
          <UserButton.MenuItems>
            <UserButton.Link label="Paramètres" labelIcon={<SettingsIcon className="size-4" />} href="/settings" />
          </UserButton.MenuItems>
        </UserButton>
      </div>
    </nav>
  );
};

export default MobileNav;
