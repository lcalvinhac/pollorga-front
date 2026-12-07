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
import { useMemo } from "react"

const PatientsList = () => {
    const searchParams = useSearchParams();
    const search = searchParams.get("search");
    const router = useRouter();
    const patients = useQuery(api.patients.get, { search: search || "" })

    const filteredPatients = useMemo(() => {
        if (!patients) return [];
        if (!search) return patients;
        return patients.filter(patient =>
            patient.firstName.toLowerCase().includes(search.toLowerCase()) ||
            patient.lastName.toLowerCase().includes(search.toLowerCase())
        );
    }, [patients, search])

    if (patients == undefined) return

    if (!filteredPatients.length && search) {
        return <NoPatientsFound />
    }

    if (!patients.length) {
        return <EmptyPatients />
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
                {filteredPatients.map((patient) => {
                    return (
                        <TableRow key={patient._id}>
                            <TableCell className="font-medium">
                                <button type="button" className="text-left transition-colors hover:text-brand" onClick={() => router.push(`/patients/${patient._id}`)}>
                                    {patient.firstName} {patient.lastName}
                                </button>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{patient.email}</TableCell>
                            <TableCell>
                                <PatientStatus patientId={patient._id} status={patient.status as "active" | "completed" | "pending"} />
                            </TableCell>
                            <TableCell>
                                <LastSeance patientId={patient._id} />
                            </TableCell>
                            <TableCell>
                                <SeanceStatus patientId={patient._id} />
                            </TableCell>
                            <TableCell className="w-12 text-right">
                                <PatientActions id={patient._id}>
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