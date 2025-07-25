"use client"

import { useRouter } from "next/navigation";
import { CalendarIcon, ReceiptIcon, SettingsIcon, StethoscopeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const menuData = [
    {
        label: "Agenda",
        icon: <CalendarIcon size={24} />
    },
    {
        label: "Patients",
        icon: <StethoscopeIcon size={24} />
    },
    // {
    //     label: "Inbox",
    //     icon: <InboxIcon size={24} />
    // },
    // {
    //     label: "Tasks",
    //     icon: <ClipboardCheckIcon size={24} />
    // },
    {
        label: "Facturation",
        icon: <ReceiptIcon size={24} />
    },
    // {
    //     label: "Activity",
    //     icon: <SquareActivityIcon size={24} />
    // },
]

const UserMenu = () => {
    const router = useRouter()
    return (
        <div className="relative w-full">
            <div className="flex flex-col cursor-pointer gap-1 font-medium">
                {menuData.map((item, index) => (
                    <Button
                        className="justify-start"
                        variant={"ghost"}
                        key={index}
                        onClick={() => router.push(`/${item.label.toLowerCase()}`)}
                    >
                        {item.icon}
                        {item.label}
                    </Button>
                ))}
                <hr className="opacity-50" />
                <Button
                    className="justify-start"
                    variant={"ghost"}
                    onClick={() => router.push("/settings")}
                >
                    <SettingsIcon size={24} />
                    Paramètres
                </Button>
            </div>
        </div>
    )
}

export default UserMenu;