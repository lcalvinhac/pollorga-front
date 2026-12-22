"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { formatDesiredSlot } from "@/convex/lib/waitlist";
import { formatDate, formatDateToFrLocale } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

/**
 * Liste d'attente (étape F4.3) : patients sans séance (statut « En attente ») inscrits depuis leur
 * dossier, du plus ancien au plus récent.
 */
export function WaitlistList() {
    const patients = useQuery(api.waitlist.list, {});

    if (patients === undefined) {
        return (
            <div className="space-y-2" role="status" aria-label="Chargement de la liste d'attente">
                {Array.from({ length: 3 }, (_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                ))}
            </div>
        );
    }

    if (!patients.length) {
        return (
            <div className="flex h-full flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card p-12 text-center">
                <h2 className="text-xl font-semibold">Aucun patient en attente</h2>
                <p className="max-w-sm text-sm text-muted-foreground">
                    Inscrivez un patient sans séance depuis son dossier, avec les créneaux qu&apos;il souhaite :
                    quand une séance est annulée sur l&apos;un d&apos;eux, il vous sera proposé.
                </p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow className="hover:bg-transparent">
                    <TableHead>Nom</TableHead>
                    <TableHead>En attente depuis</TableHead>
                    <TableHead>Créneaux souhaités</TableHead>
                    <TableHead className="hidden md:table-cell">Remarque</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {patients.map((patient) => (
                    <TableRow key={patient._id}>
                        <TableCell className="font-medium">
                            <Link href={`/patients/${patient._id}`} className="transition-colors hover:text-brand">
                                {patient.firstName} {patient.lastName}
                            </Link>
                        </TableCell>
                        <TableCell className="tabular text-muted-foreground">
                            {formatDateToFrLocale(formatDate(new Date(patient.since)))}
                        </TableCell>
                        <TableCell>
                            <ul className="flex flex-wrap gap-1.5">
                                {patient.desiredSlots.map((slot, index) => (
                                    <li key={index} className="rounded-md bg-muted px-2 py-0.5 text-xs tabular">
                                        {formatDesiredSlot(slot)}
                                    </li>
                                ))}
                            </ul>
                        </TableCell>
                        <TableCell className="hidden max-w-xs truncate text-muted-foreground md:table-cell">
                            {patient.note}
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}
