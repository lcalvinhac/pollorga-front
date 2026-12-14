"use client";

import Link from "next/link";
import Image from "next/image";
import { UserButton } from "@clerk/nextjs";
import UserMenu from "./user-menu";
import { Calendar } from "@/components/ui/calendar";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/utils";

const OrgSidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [date, setDate] = useState<Date | undefined>(new Date());

  const onSelect = (date: Date | undefined) => {
    setDate(date);
    if (date) {
      router.push(`/agenda?date=${formatDate(date)}`);
    }
  };

  return (
    <aside className="hidden lg:flex print:hidden flex-col h-full w-64 shrink-0 border-r border-border bg-card">
      <div className="flex flex-col gap-8 px-4 py-5">
        <Link href="/" className="flex items-center gap-3 rounded-md px-2 py-1 transition-opacity hover:opacity-80">
          <Image src="/logo.svg" alt="" width={36} height={36} priority />
          <span className="text-xl font-semibold tracking-tight">Pollorga</span>
        </Link>
        <UserMenu />
        <div className="px-3">
          <UserButton showName />
        </div>
      </div>
      {pathname === "/agenda" && (
        <div className="mt-auto border-t border-border px-2 py-4">
          <Calendar
            mode="single"
            selected={date}
            fixedWeeks
            onSelect={onSelect}
          />
        </div>
      )}
    </aside>
   );
}

export default OrgSidebar;
