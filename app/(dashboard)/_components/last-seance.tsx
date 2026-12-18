import { api } from "@/convex/_generated/api";
import type { PatientRow } from "./patients-list";
import { useRef, useState } from "react";
import { NoteModal } from "@/components/modals/note-modal";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { formatDateToFrLocale } from "@/lib/utils";

interface LastSeanceProps {
    lastSeance: PatientRow["lastSeance"];
}

const LastSeance = ({ lastSeance }: LastSeanceProps) => {
    const router = useRouter();
    const note = lastSeance?.note ?? null;
    const updateNote = useApiMutation(api.notes.update);
    const removeNote = useApiMutation(api.notes.remove);
    const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
    const noteButtonRef = useRef<HTMLButtonElement>(null);

    const handleNoteClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsNoteModalOpen(true);
    };

    const onRemoveNote = () => {
        if (!note) return;

        removeNote.mutate({ id: note._id })
            .then(() => {
                toast.success("Note supprimée");
                setIsNoteModalOpen(false);
            })
            .catch(() => toast.error("La note n'a pas pu être supprimée. Réessayez."));
    };

    const onUpdateNote = (text: string) => {
        if (!note) return;

        updateNote.mutate({ id: note._id, text })
            .then(() => {
                toast.success("Note modifiée");
                setIsNoteModalOpen(false);
            })
            .catch(() => toast.error("La note n'a pas pu être modifiée. Réessayez."));
    };

    // La date est déjà au format YYYY-MM-DD : pas de conversion (toISOString() décale en UTC).
    const handleDateClick = (dateStr: string) => {
        router.push(`/agenda?date=${dateStr}`);
    };

    if (!lastSeance) return <span className="text-muted-foreground">—</span>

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
                        ref={noteButtonRef}
                        type="button"
                        className="text-xs text-brand underline-offset-4 hover:underline"
                        onClick={handleNoteClick}
                    >
                        Voir la note
                    </button>
                )}
            </div>
            {note && (
                <NoteModal
                    isOpen={isNoteModalOpen}
                    onClose={() => setIsNoteModalOpen(false)}
                    onSubmit={onUpdateNote}
                    disabled={updateNote.pending}
                    initialText={note.text}
                    mode="edit"
                    onDelete={onRemoveNote}
                    returnFocusRef={noteButtonRef}
                />
            )}
        </div>
    )
}

export default LastSeance;