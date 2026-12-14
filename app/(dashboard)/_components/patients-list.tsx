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
import { formatDate } from "@/lib/utils"
import type { FunctionReturnType } from "convex/server"
import { Skeleton } from "@/components/ui/skeleton"

export type PatientRow = FunctionReturnType<typeof api.patientList.list>[number];

const PatientsList = () => {
    const searchParams = useSearchParams();
    const search = searchParams.get("search")?.trim();
    const router = useRouter();
    // Date locale du jour : la dernière séance affichée est la dernière <= aujourd'hui.
    const today = formatDate(new Date());
    const patients = useQuery(api.patientList.list, { search: search || "", today })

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
                    <TableHead>Nom</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Statut du suivi</TableHead>
                    <TableHead>Dernier rdv.</TableHead>
                    <TableHead>Facturation</TableHead>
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
                            <TableCell className="text-muted-foreground">{patient.email}</TableCell>
                            <TableCell>
                                <PatientStatus status={patient.status} />
                            </TableCell>
                            <TableCell>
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