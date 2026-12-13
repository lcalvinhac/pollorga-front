import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Button } from "@/components/ui/button";
import { useQuery } from "convex/react";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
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

    const updateNote = useApiMutation(api.notes.update);
    const deleteNote = useApiMutation(api.notes.remove);

    const handleUpdateNote = (id: Id<"notes">) => {
        if (!editText.trim()) return;
        updateNote.mutate({ id, text: editText })
            .then(() => setEditingNote(null))
            .catch(() => toast.error("La note n'a pas pu être mise à jour..."));
    };

    const handleDeleteNote = (id: Id<"notes">) => {
        deleteNote.mutate({ id })
            .then(() => toast.success("Note supprimée"))
            .catch(() => toast.error("La note n'a pas pu être supprimée..."));
    };

    if (!notes) return null;

    return (
        <section className="flex min-h-0 flex-col gap-4">
            <h2 className="text-lg font-semibold">Notes de séance</h2>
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
                                <Textarea
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                />
                                <div className="flex gap-2 justify-end">
                                    <Button variant="outline" onClick={() => setEditingNote(null)}>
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
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Modifier la note"
                                            onClick={() => {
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