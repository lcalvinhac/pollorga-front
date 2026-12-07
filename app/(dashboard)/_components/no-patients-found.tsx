"use client"

import Image from "next/image"
import { useEffect } from "react"
import { toast } from "sonner"

export const NoPatientsFound = () => {
    useEffect(() => {
        toast.warning("Aucun patient trouvé")
    }, [])
    return (
        <div className="flex h-full flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card p-12 text-center">
            <Image alt="" src={"/note.svg"} height={96} width={96} />
            <h2 className="text-xl font-semibold">Aucun patient ne correspond à cette recherche</h2>
            <p className="text-sm text-muted-foreground">Vérifiez l&apos;orthographe du nom ou du prénom.</p>
        </div>
    )
}