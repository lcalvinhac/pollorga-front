"use client";

import { useSearchParams } from "next/navigation";
import { SegmentedControl } from "@/components/ui/segmented-control";
import AddPatientButton from "../../_components/add-patient-btn";
import PatientsList from "../../_components/patients-list";
import SearchInput from "../../_components/search-input";
import { WaitlistList } from "./waitlist-list";

/** Valeur de `?vue=` qui affiche la liste d'attente (étape F4.3). */
const WAITLIST_VIEW = "attente";

const VIEWS = [
    { href: "/patients", label: "Tous les patients", waitlist: false },
    { href: `/patients?vue=${WAITLIST_VIEW}`, label: "Liste d'attente", waitlist: true },
] as const;

/** Onglets de /patients : tous les patients, ou la liste d'attente (dans l'URL, pour survivre à un rechargement). */
export function PatientsView() {
    const isWaitlist = useSearchParams().get("vue") === WAITLIST_VIEW;

    return (
        <>
            <SegmentedControl
                label="Vues des patients"
                items={VIEWS.map((view) => ({ href: view.href, label: view.label, current: view.waitlist === isWaitlist }))}
            />
            {!isWaitlist && (
                <div className="flex flex-wrap items-center gap-3">
                    <SearchInput />
                    <AddPatientButton />
                </div>
            )}
            <div className="min-h-0 flex-1">
                {isWaitlist ? <WaitlistList /> : <PatientsList />}
            </div>
        </>
    );
}
