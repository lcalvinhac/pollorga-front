import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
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

    if (lastSeance == undefined) return <div>-</div>

    return (
        <div className="pt-3 cursor-pointer hover:opacity-80">
            <div className="flex flex-col justify-center">
                <div
                    onClick={() => handleDateClick(lastSeance.date)}
                    className="hover:text-blue-500"
                >
                    {formatDateToFrLocale(lastSeance.date)}
                </div>
                <div
                    className="text-xs text-blue-500 hover:underline"
                    onClick={handleNoteClick}
                >
                    {note && "Notes"}
                </div>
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