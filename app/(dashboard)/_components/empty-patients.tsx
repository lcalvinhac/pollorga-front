"use client"

import Image from "next/image"

export const EmptyPatients = () => {
    return (
        <div className="h-full flex flex-col justify-center items-center">
                <Image
                    alt="Empty"
                    src={"./note.svg"}
                    height={128}
                    width={128}
                    />
                <h2 className="text-2xl font-semibold mt-6">Ajoutez votre premier patient...</h2>
        </div>
    )
}