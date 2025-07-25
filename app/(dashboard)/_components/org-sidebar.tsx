"use client";

import Link from "next/link";
import Image from "next/image";
import { Poppins } from "next/font/google";
import { cn } from "@/lib/utils";
import UserMenu from "./user-menu";
import { Calendar } from "@/components/ui/calendar";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const font = Poppins({
  subsets: ["latin"],
  weight: ["600"],
})

const OrgSidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [date, setDate] = useState<Date | undefined>(new Date());

  const onSelect = (date: Date | undefined) => {
    setDate(date);
    if (date) {
      const formattedDate = date.toISOString().split('T')[0];
      router.push(`/agenda?date=${formattedDate}`);
    }
  };

  return (
    <div className="hidden lg:flex flex-col h-h-full justify-between bg-white shadow-right-md w-64">
      <div className="flex flex-col gap-6 p-5 pl-6 h-full">
        <Link href="/">
          <div className="flex items-center gap-x-2">
            <Image
              src="/logo.svg"
              alt="Logo"
              width={60}
              height={60}
              />
            <span className={cn("font-semibold text-2xl", font.className)}>Pollorga</span>
          </div>
        </Link>
        <div className="space-y-1 w-full">
          <UserMenu />
        </div>
      </div>
      {pathname === "/agenda" && (
        <Calendar
          className="h-2/3"
          mode="single"
          selected={date}
          onSelect={onSelect}
        />
      )}
    </div>
   );
}

export default OrgSidebar;