"use client"

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, ChartColumn, HomeIcon, ReceiptEuro, SettingsIcon, StethoscopeIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const menuData = [
    { label: "Accueil", href: "/", icon: HomeIcon },
    { label: "Agenda", href: "/agenda", icon: CalendarIcon },
    { label: "Patients", href: "/patients", icon: StethoscopeIcon },
    { label: "Facturation", href: "/facturation", icon: ReceiptEuro },
    { label: "Rapports", href: "/rapports", icon: ChartColumn },
];

export const isNavActive = (href: string, pathname: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

const NavLink = ({ href, label, icon: Icon }: (typeof menuData)[number]) => {
    const pathname = usePathname();
    const isActive = isNavActive(href, pathname);

    return (
        <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
                "group flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
        >
            <Icon className="size-[18px] shrink-0 transition-transform duration-150 group-hover:scale-110" />
            {label}
        </Link>
    );
};

const UserMenu = () => {
    return (
        <nav aria-label="Navigation principale" className="flex flex-col gap-1">
            {menuData.map((item) => (
                <NavLink key={item.href} {...item} />
            ))}
            <hr className="my-3 border-border" />
            <NavLink label="Paramètres" href="/settings" icon={SettingsIcon} />
        </nav>
    )
}

export default UserMenu;
