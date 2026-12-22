import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Button } from "@/components/ui/button";
import { useQuery } from "convex/react";
import { Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { formatDateToFrLocale } from "@/lib/utils";

interface PatientNotesProps {
    patientId: Id<"patients">;
}

const PatientNotes = ({ patientId }: PatientNotesProps) => {
    const notes = useQuery(api.notes.get_patient_notes, { patientId });

    const [editingNote, setEditingNote] = useState<Id<"notes"> | null>(null);
    const [editText, setEditText] = useState("");
    // The pencil is unmounted while its note is edited: remember which one gets
    // the focus back, and focus it when it mounts again.
    const refocusNoteId = useRef<Id<"notes"> | null>(null);

    const closeEditor = (id: Id<"notes">) => {
        refocusNoteId.current = id;
        setEditingNote(null);
    };

    const updateNote = useApiMutation(api.notes.update);
    const deleteNote = useApiMutation(api.notes.remove);

    const handleUpdateNote = (id: Id<"notes">) => {
        if (!editText.trim()) return;
        updateNote.mutate({ id, text: editText })
            .then(() => closeEditor(id))
            .catch(() => toast.error("La note n'a pas pu être modifiée. Réessayez."));
    };

    const handleDeleteNote = (id: Id<"notes">) => {
        deleteNote.mutate({ id })
            .then(() => toast.success("Note supprimée"))
            .catch(() => toast.error("La note n'a pas pu être supprimée. Réessayez."));
    };

    if (!notes) return null;

    return (
        <section className="flex min-h-0 flex-col gap-4">
            <h2 className="text-base font-semibold">Notes de séance</h2>
            {notes.length === 0 && (
                <p className="rounded-xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">
                    Aucune note pour ce patient.
                </p>
            )}
            <div className="space-y-3">
                {notes.map((note) => (
                    <article key={note._id} className="rounded-xl border bg-card p-5 shadow-card">
                        {editingNote === note._id ? (
                            <div className="flex flex-col gap-2">
                                <h3 className="text-sm font-semibold tabular">{note.seanceDate ? formatDateToFrLocale(note.seanceDate) : "Séance supprimée"}</h3>
                                <Textarea
                                    autoFocus
                                    className="min-h-60"
                                    aria-label={note.seanceDate ? `Note du ${formatDateToFrLocale(note.seanceDate)}` : "Note d'une séance supprimée"}
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                />
                                <div className="flex gap-2 justify-end">
                                    <Button variant="outline" onClick={() => closeEditor(note._id)}>
                                        Annuler
                                    </Button>
                                    <Button onClick={() => handleUpdateNote(note._id)}>
                                        Enregistrer
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex max-h-48 flex-col items-start gap-3 overflow-y-auto">
                                <div className="sticky top-0 flex w-full items-center justify-between bg-card">
                                    <h3 className="text-sm font-semibold tabular">{note.seanceDate ? formatDateToFrLocale(note.seanceDate) : "Séance supprimée"}</h3>
                                    <div className="flex gap-1">
                                        <Button
                                            ref={(button) => {
                                                if (button && refocusNoteId.current === note._id) {
                                                    refocusNoteId.current = null;
                                                    button.focus();
                                                }
                                            }}
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Modifier la note"
                                            onClick={() => {
                                                refocusNoteId.current = null;
                                                setEditingNote(note._id);
                                                setEditText(note.text);
                                            }}
                                        >
                                            <Pencil size={16} />
                                        </Button>
                                        <ConfirmModal
                                            header="Supprimer la note"
                                            description="La note sera définitivement supprimée. Continuer ?"
                                            onConfirm={() => handleDeleteNote(note._id)}
                                            disabled={deleteNote.pending}
                                            confirmLabel="Supprimer"
                                            destructive
                                        >
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Supprimer la note"
                                            >
                                                <Trash2 size={16} />
                                            </Button>
                                        </ConfirmModal>
                                    </div>
                                </div>
                                <p className="text-sm leading-relaxed text-foreground/90">{note.text}</p>
                            </div>
                        )}
                    </article>
                ))}
            </div>
        </section>
    );
};

export default PatientNotes;