"use client"

import Image from "next/image"
import { useEffect } from "react"
import { toast } from "sonner"

export const NoPatientsFound = () => {
    useEffect(() => {
        toast.warning("No patients found...")
    }, [])
    return (
        <div className="h-full flex flex-col items-center justify-center">
            <Image
                alt="Empty"
                src={"./note.svg"}
                height={128}
                width={128}
            />
        </div>
    )
}