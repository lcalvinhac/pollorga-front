"use client"

import Image from "next/image"

export const EmptyPatients = () => {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card p-12 text-center">
                <Image alt="" src={"/note.svg"} height={96} width={96} />
                <h2 className="text-xl font-semibold">Aucun patient pour l&apos;instant</h2>
                <p className="max-w-sm text-sm text-muted-foreground">
                    Ajoutez votre premier patient pour planifier ses séances et préparer ses factures.
                </p>
        </div>
    )
}