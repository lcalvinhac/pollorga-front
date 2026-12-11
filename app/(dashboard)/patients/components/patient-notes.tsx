import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Button } from "@/components/ui/button";
import { useQuery } from "convex/react";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";

interface PatientNotesProps {
    patientId: Id<"patients">;
}

const PatientNotes = ({ patientId }: PatientNotesProps) => {
    const notes = useQuery(api.notes.get_patient_notes, { patientId });
    const seances = useQuery(api.seance.seance_by_patient_id, { id: patientId })

    const [editingNote, setEditingNote] = useState<Id<"notes"> | null>(null);
    const [editText, setEditText] = useState("");

    const updateNote = useApiMutation(api.notes.update);
    const deleteNote = useApiMutation(api.notes.remove);

    const handleUpdateNote = async (id: Id<"notes">) => {
        if (!editText.trim()) return;
        await updateNote.mutate({
            id,
            text: editText
        });
        setEditingNote(null);
    };

    const handleDeleteNote = async (id: Id<"notes">) => {
        await deleteNote.mutate({ id });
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
                                    <h3 className="text-sm font-semibold tabular">{seances?.find((seance) => seance._id === note.seanceId)?.date}</h3>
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
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label="Supprimer la note"
                                            onClick={() => handleDeleteNote(note._id)}
                                            >
                                            <Trash2 size={16} />
                                        </Button>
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