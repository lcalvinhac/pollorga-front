import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { useSeanceCategory } from "@/hooks/use-seance-category";
import { cn, formatDate, formatDateToFrLocale } from "@/lib/utils";
import { useQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";

interface PatientSeancesProps {
    patientId: Id<"patients">;
}

const SeanceRow = ({ seance }: { seance: Doc<"seances"> }) => {
    const categoryOf = useSeanceCategory();
    return (
        <li>
            <Link
                href={`/agenda?date=${seance.date}`}
                className="flex h-11 items-center gap-3 rounded-lg border bg-card px-4 text-sm transition-colors hover:border-foreground/20 hover:bg-accent"
            >
                <span className={cn(
                    "size-2 shrink-0 rounded-full",
                    categoryOf(seance.type) === "bilan" ? "bg-brand" : "bg-primary"
                )} />
                <span className="font-medium">{seance.type}</span>
                {seance.isBilled && (
                    <Badge variant="neutral">Facturée</Badge>
                )}
                <span className="ml-auto flex gap-2 font-mono text-xs tabular">
                    <span>{formatDateToFrLocale(seance.date)}</span>
                    <span className="text-muted-foreground">{seance.time}</span>
                </span>
            </Link>
        </li>
    );
};

const SeanceGroup = ({ title, seances, empty }: { title: string; seances: Doc<"seances">[]; empty: string }) => (
    <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
        {seances.length === 0 ? (
            <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
            <ul className="flex flex-col gap-2">
                {seances.map((seance) => <SeanceRow key={seance._id} seance={seance} />)}
            </ul>
        )}
    </div>
);

/** Prochaines et dernières séances du patient ; chaque ligne ouvre l'agenda sur le jour de la séance. */
const PatientSeances = ({ patientId }: PatientSeancesProps) => {
    // Jour local du navigateur, figé au montage : sépare les séances à venir des passées.
    const [today] = useState(() => formatDate(new Date()));
    const seances = useQuery(api.seance.list_by_patient, { patientId, today });

    if (!seances) return null;

    return (
        <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Séances</h2>
            <SeanceGroup title="À venir" seances={seances.upcoming} empty="Aucune séance prévue." />
            <SeanceGroup title="Passées" seances={seances.past} empty="Aucune séance passée." />
        </section>
    );
};

export default PatientSeances;
