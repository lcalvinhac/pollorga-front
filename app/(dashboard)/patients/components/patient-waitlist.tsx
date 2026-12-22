"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { WEEKDAYS, WEEKDAY_LABELS } from "@/convex/lib/unavailability";
import {
    WAITLIST_MAX_SLOTS,
    WAITLIST_NOTE_MAX_LENGTH,
    formatDesiredSlot,
    waitlistError,
    type DesiredSlot,
} from "@/convex/lib/waitlist";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { formatDate, formatDateToFrLocale } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

/** Heures proposées, au quart d'heure, de 07:00 à 21:00 (comme les horaires d'ouverture). */
const TIME_OPTIONS = Array.from({ length: (21 - 7) * 4 + 1 }, (_, i) => {
    const minutes = 7 * 60 + i * 15;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

/** Créneau proposé à l'ajout (lundi matin), que le praticien ajuste. */
const NEW_SLOT: DesiredSlot = { weekday: 1, from: "09:00", to: "12:00" };

type PatientWaitlistProps = {
    patientId: Id<"patients">;
    status: Doc<"patients">["status"];
    waitlist: Doc<"patients">["waitlist"];
};

/**
 * Inscription du patient sur la liste d'attente (étape F4.3) : jours et plages horaires souhaités,
 * remarque facultative. La liste (onglet « Liste d'attente » de /patients) ne montre que les
 * patients sans séance (statut « En attente ») ; quand une séance est annulée, ceux dont un
 * créneau souhaité la contient sont proposés.
 */
export function PatientWaitlist({ patientId, status, waitlist }: PatientWaitlistProps) {
    const headingId = useId();
    const noteId = useId();
    const [editing, setEditing] = useState(false);
    const [slots, setSlots] = useState<DesiredSlot[]>([]);
    const [note, setNote] = useState("");
    const setWaitlist = useApiMutation(api.waitlist.set);
    const removeWaitlist = useApiMutation(api.waitlist.remove);
    const pending = setWaitlist.pending || removeWaitlist.pending;

    // Un patient suivi (actif ou terminé) sans inscription n'a rien à faire ici.
    if (status !== "pending" && !waitlist) return null;

    const startEditing = () => {
        setSlots(waitlist ? waitlist.desiredSlots : [NEW_SLOT]);
        setNote(waitlist?.note ?? "");
        setEditing(true);
    };

    const updateSlot = (index: number, change: Partial<DesiredSlot>) =>
        setSlots((current) => current.map((slot, i) => (i === index ? { ...slot, ...change } : slot)));

    const save = async () => {
        const input = { desiredSlots: slots, note };
        const error = waitlistError(input);
        if (error) {
            toast.error(error);
            return;
        }
        try {
            await setWaitlist.mutate({ patientId, waitlist: input });
            toast.success(waitlist ? "Liste d'attente mise à jour" : "Patient inscrit sur la liste d'attente");
            setEditing(false);
        } catch (err) {
            toast.error(convexErrorMessage(err, "La liste d'attente n'a pas pu être enregistrée. Réessayez."));
        }
    };

    const remove = async () => {
        try {
            await removeWaitlist.mutate({ patientId });
            toast.success("Patient retiré de la liste d'attente");
            setEditing(false);
        } catch (err) {
            toast.error(convexErrorMessage(err, "Le patient n'a pas pu être retiré de la liste d'attente. Réessayez."));
        }
    };

    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <h2 id={headingId} className="text-sm font-medium">Liste d&apos;attente</h2>
                <span className="text-xs text-muted-foreground">
                    {status !== "pending"
                        ? "Le patient a déjà des séances : il n'apparaît plus dans la liste d'attente."
                        : waitlist
                            ? `En attente depuis le ${formatDateToFrLocale(formatDate(new Date(waitlist.since)))}. Quand une séance est annulée sur l'un de ces créneaux, il vous est proposé.`
                            : "Indiquez les créneaux souhaités : quand une séance est annulée sur l'un d'eux, le patient vous est proposé."}
                </span>
            </div>

            {editing ? (
                <div className="flex flex-col gap-3">
                    <ul className="flex flex-col gap-2">
                        {slots.map((slot, index) => (
                            <li key={index} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2">
                                <NativeSelect
                                    aria-label={`Créneau ${index + 1}, jour`}
                                    value={String(slot.weekday)}
                                    disabled={pending}
                                    onChange={(e) => updateSlot(index, { weekday: Number(e.target.value) })}
                                >
                                    {WEEKDAYS.map((weekday) => (
                                        <option key={weekday} value={weekday}>{WEEKDAY_LABELS[weekday]}</option>
                                    ))}
                                </NativeSelect>
                                <NativeSelect
                                    aria-label={`Créneau ${index + 1}, à partir de`}
                                    value={slot.from}
                                    disabled={pending}
                                    onChange={(e) => updateSlot(index, { from: e.target.value })}
                                >
                                    {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
                                </NativeSelect>
                                <NativeSelect
                                    aria-label={`Créneau ${index + 1}, jusqu'à`}
                                    value={slot.to}
                                    disabled={pending}
                                    onChange={(e) => updateSlot(index, { to: e.target.value })}
                                >
                                    {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
                                </NativeSelect>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Retirer le créneau ${index + 1}`}
                                    disabled={pending || slots.length === 1}
                                    onClick={() => setSlots((current) => current.filter((_, i) => i !== index))}
                                >
                                    <Trash2 />
                                </Button>
                            </li>
                        ))}
                    </ul>
                    {slots.length < WAITLIST_MAX_SLOTS && (
                        <div>
                            <Button
                                variant="outline"
                                size="sm"
                                disabled={pending}
                                onClick={() => setSlots((current) => [...current, NEW_SLOT])}
                            >
                                <Plus />
                                Ajouter un créneau
                            </Button>
                        </div>
                    )}
                    <div className="flex flex-col gap-2">
                        <Label htmlFor={noteId} className="text-xs font-normal">Remarque (facultatif)</Label>
                        <Textarea
                            id={noteId}
                            value={note}
                            maxLength={WAITLIST_NOTE_MAX_LENGTH}
                            disabled={pending}
                            onChange={(e) => setNote(e.target.value)}
                            className="min-h-16"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button variant="link" disabled={pending} onClick={() => setEditing(false)}>
                            Annuler
                        </Button>
                        <Button disabled={pending} onClick={() => void save()}>
                            Enregistrer
                        </Button>
                    </div>
                </div>
            ) : waitlist ? (
                <div className="flex flex-col gap-3">
                    <ul className="flex flex-wrap gap-2 text-sm">
                        {waitlist.desiredSlots.map((slot, index) => (
                            <li key={index} className="rounded-md bg-muted px-2 py-1 tabular">{formatDesiredSlot(slot)}</li>
                        ))}
                    </ul>
                    {waitlist.note && <p className="text-sm text-muted-foreground">{waitlist.note}</p>}
                    <div className="flex flex-wrap gap-2">
                        {status === "pending" && (
                            <Button variant="outline" size="sm" disabled={pending} onClick={startEditing}>
                                Modifier les créneaux
                            </Button>
                        )}
                        <Button variant="outline" size="sm" disabled={pending} onClick={() => void remove()}>
                            Retirer de la liste
                        </Button>
                    </div>
                </div>
            ) : (
                <div>
                    <Button variant="outline" size="sm" onClick={startEditing}>
                        Inscrire sur la liste d&apos;attente
                    </Button>
                </div>
            )}
        </section>
    );
}
