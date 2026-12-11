import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useState } from "react";
import { NoteModal } from "@/components/modals/note-modal";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { formatDateToFrLocale } from "@/lib/utils";

interface LastSeanceProps {
    patientId: Id<"patients">;
}

const LastSeance = ({ patientId }: LastSeanceProps) => {
    const router = useRouter();
    const lastSeance = useQuery(api.seance.get_last_seance, { id: patientId });
    const note = useQuery(api.notes.get_seance_note,
        lastSeance ? { seanceId: lastSeance._id } : "skip"
    );
    const updateNote = useApiMutation(api.notes.update);
    const removeNote = useApiMutation(api.notes.remove);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);

    const handleNoteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsNoteModalOpen(true);
    };

    const onRemoveNote = () => {
        if (!note) return;

        removeNote.mutate({ id: note._id })
            .then(() => {
                toast.success("Note supprimée !");
                setIsNoteModalOpen(false);
            })
            .catch(() => toast.error("La note n'a pas pu être supprimée..."));
    };

    const onUpdateNote = (text: string) => {
        if (!note) return;

        updateNote.mutate({ id: note._id, text })
            .then(() => {
                toast.success("Note mise à jour !");
                setIsNoteModalOpen(false);
            })
            .catch(() => toast.error("La note n'a pas pu être mise à jour..."));
    };

    const handleDateClick = (dateStr: string) => {
        const date = new Date(dateStr);
        const isoDate = date.toISOString().split('T')[0];
        router.push(`/agenda?date=${isoDate}`);
    };

    if (lastSeance == undefined) return <span className="text-muted-foreground">—</span>

    return (
        <div>
            <div className="flex flex-col items-start gap-0.5">
                <button
                    type="button"
                    onClick={() => handleDateClick(lastSeance.date)}
                    className="tabular transition-colors hover:text-brand"
                >
                    {formatDateToFrLocale(lastSeance.date)}
                </button>
                {note && (
                    <button
                        type="button"
                        className="text-xs text-brand underline-offset-4 hover:underline"
                        onClick={handleNoteClick}
                    >
                        Voir la note
                    </button>
                )}
            </div>
            {lastSeance && (
                <NoteModal
                    isOpen={isNoteModalOpen}
                    onClose={() => setIsNoteModalOpen(false)}
                    onSubmit={onUpdateNote}
                    disabled={updateNote.pending}
                    initialText={note?.text}
                    mode="edit"
                    onDelete={onRemoveNote}
                />
            )}
        </div>
    )
}

export default LastSeance;