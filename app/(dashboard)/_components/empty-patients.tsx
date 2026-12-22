"use client"

import Image from "next/image"
import { EmptyState } from "@/components/ui/empty-state"

export const EmptyPatients = () => {
    return (
        <EmptyState
            illustration={<Image alt="" src={"/note.svg"} height={96} width={96} />}
            title="Aucun patient pour l'instant"
            description="Ajoutez votre premier patient pour planifier ses séances et préparer ses factures."
        />
    )
}
