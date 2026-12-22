"use client"

import Image from "next/image"
import { EmptyState } from "@/components/ui/empty-state"

export const NoPatientsFound = () => {
    return (
        <EmptyState
            illustration={<Image alt="" src={"/note.svg"} height={96} width={96} />}
            title="Aucun patient ne correspond à cette recherche"
            description="Vérifiez l'orthographe du nom ou du prénom."
        />
    )
}
