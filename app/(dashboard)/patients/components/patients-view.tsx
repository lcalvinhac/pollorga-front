"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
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
            <nav aria-label="Vues des patients" className="flex w-fit rounded-md border border-input bg-card p-1">
                {VIEWS.map((view) => {
                    const current = view.waitlist === isWaitlist;
                    return (
                        <Link
                            key={view.href}
                            href={view.href}
                            aria-current={current ? "page" : undefined}
                            className={cn(
                                "rounded-sm px-3 py-1.5 text-sm font-medium transition-colors duration-150 ease-out",
                                current ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {view.label}
                        </Link>
                    );
                })}
            </nav>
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
