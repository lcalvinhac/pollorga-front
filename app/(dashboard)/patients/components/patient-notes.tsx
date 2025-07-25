import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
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
        <div className="w-1/2 p-12 overflow-y-auto">
            <div className="space-y-4">
                {notes.map((note) => (
                    <div key={note._id} className="p-4 border rounded-lg bg-white">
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
                            <div className="flex flex-col gap-4 items-start max-h-40 overflow-scroll">
                                <div className="flex justify-between items-center w-full bg-white shadow-bottom-md sticky top-0">
                                    <h2 className="font-bold">{seances?.find((seance) => seance._id === note.seanceId)?.date}</h2>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="ghost"
                                            size="icon"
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
                                            onClick={() => handleDeleteNote(note._id)}
                                            >
                                            <Trash2 size={16} />
                                        </Button>
                                    </div>
                                </div>
                                <p className="text-justify">{note.text}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default PatientNotes;