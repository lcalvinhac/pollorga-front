"use client"

import { api } from "@/convex/_generated/api"
import { useQuery } from "convex/react"
import { EmptyPatients } from "./empty-patients"
import { useRouter, useSearchParams } from "next/navigation"
import { NoPatientsFound } from "./no-patients-found"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
  } from "@/components/ui/table"
import { MoreHorizontal } from "lucide-react"
import PatientStatus from "./patient-status"
import SeanceStatus from "./seance-status"
import { PatientActions } from "@/components/patient-actions"
import LastSeance from "./last-seance"
import { formatDate, minutesToTime } from "@/lib/utils"
import { useEffect, useRef, useState } from "react"
import type { FunctionReturnType } from "convex/server"
import { Skeleton } from "@/components/ui/skeleton"

export type PatientRow = FunctionReturnType<typeof api.patientList.list>[number];

/** Date et heure locales, l'heure arrondie au quart d'heure inférieur ("16:50" -> "16:45"). */
function currentQuarter(): { today: string; now: string } {
    const date = new Date();
    const minutes = date.getHours() * 60 + date.getMinutes();
    return { today: formatDate(date), now: minutesToTime(minutes - (minutes % 15)) };
}

/**
 * Relit l'heure chaque minute, mais ne change d'objet qu'au quart d'heure suivant :
 * les arguments de la query changent au plus tous les 15 minutes.
 */
function useCurrentQuarter(): { today: string; now: string } {
    const [quarter, setQuarter] = useState(currentQuarter);
    useEffect(() => {
        const id = setInterval(() => {
            const next = currentQuarter();
            setQuarter((prev) => (prev.today === next.today && prev.now === next.now ? prev : next));
        }, 60_000);
        return () => clearInterval(id);
    }, []);
    return quarter;
}

const PatientsList = () => {
    const searchParams = useSearchParams();
    const search = searchParams.get("search")?.trim();
    const router = useRouter();
    // Date et quart d'heure locaux : la dernière séance affichée est la dernière déjà commencée.
    const { today, now } = useCurrentQuarter();
    const searchKey = search || "";
    const result = useQuery(api.patientList.list, { search: searchKey, today, now })
    // Quand `today` ou `now` change, useQuery repasse à undefined le temps de l'aller-retour :
    // garder le résultat précédent de la même recherche plutôt que de réafficher le squelette.
    const previous = useRef<{ search: string; patients: PatientRow[] } | null>(null);
    if (result !== undefined) previous.current = { search: searchKey, patients: result };
    const patients = result ?? (previous.current?.search === searchKey ? previous.current.patients : undefined);

    if (patients === undefined) {
        return (
            <div className="space-y-2" role="status" aria-label="Chargement des patients">
                {Array.from({ length: 5 }, (_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                ))}
            </div>
        )
    }

    if (!patients.length) {
        return search ? <NoPatientsFound /> : <EmptyPatients />
    }

    return (
        <Table>
            <TableHeader>
                <TableRow className="hover:bg-transparent">
                    <TableHead className="whitespace-nowrap">Nom</TableHead>
                    <TableHead className="hidden whitespace-nowrap lg:table-cell">E-mail</TableHead>
                    <TableHead className="hidden whitespace-nowrap md:table-cell">Statut du suivi</TableHead>
                    <TableHead className="hidden whitespace-nowrap md:table-cell">Dernière séance</TableHead>
                    <TableHead className="whitespace-nowrap">Facturation</TableHead>
                    <TableHead><span className="sr-only">Actions</span></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody className="overflow-y-auto">
                {patients.map((patient) => {
                    return (
                        <TableRow key={patient._id}>
                            <TableCell className="font-medium">
                                <button type="button" className="text-left transition-colors hover:text-brand" onClick={() => router.push(`/patients/${patient._id}`)}>
                                    {patient.firstName} {patient.lastName}
                                </button>
                            </TableCell>
                            <TableCell className="hidden text-muted-foreground lg:table-cell">{patient.email}</TableCell>
                            <TableCell className="hidden md:table-cell">
                                <PatientStatus status={patient.status} />
                            </TableCell>
                            <TableCell className="hidden md:table-cell">
                                <LastSeance lastSeance={patient.lastSeance} />
                            </TableCell>
                            <TableCell>
                                <SeanceStatus patientId={patient._id} billing={patient.billing} />
                            </TableCell>
                            <TableCell className="w-12 text-right">
                                <PatientActions id={patient._id} firstName={patient.firstName} lastName={patient.lastName}>
                                    <button type="button" aria-label={`Actions pour ${patient.firstName} ${patient.lastName}`} className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                                        <MoreHorizontal className="size-4" />
                                    </button>
                                </PatientActions>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    )

}

export default PatientsList;