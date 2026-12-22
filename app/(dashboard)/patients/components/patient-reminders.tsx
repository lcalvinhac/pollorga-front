"use client";

import { useId } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { CircleAlertIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type PatientRemindersProps = {
    patientId: Id<"patients">;
    /** `patients.reminders` : `false` = désinscrit ; absent = reçoit les rappels. */
    reminders: boolean | undefined;
};

/**
 * Désinscription d'un patient des rappels de séance par e-mail (étape F4.1). Les rappels ne
 * partent que si le praticien les a aussi activés dans les paramètres : sinon l'interrupteur est
 * désactivé (il garde le choix du patient) et un encart renvoie vers les paramètres.
 */
export function PatientReminders({ patientId, reminders }: PatientRemindersProps) {
    const switchId = useId();
    const hintId = useId();
    const disabledHintId = useId();
    const profile = useQuery(api.practitioners.get, {});
    // `undefined` pendant le chargement : interrupteur désactivé, sans encart avant de savoir.
    const practitionerRemindersOff = profile !== undefined && profile?.seanceReminders !== true;
    const setReminders = useApiMutation(api.patients.set_reminders);

    const onCheckedChange = async (checked: boolean) => {
        try {
            await setReminders.mutate({ id: patientId, reminders: checked });
            toast.success(checked ? "Le patient recevra les rappels de séance" : "Le patient ne recevra plus les rappels de séance");
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le réglage n'a pas pu être enregistré. Réessayez."));
        }
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <Label htmlFor={switchId}>Rappels de séance par e-mail</Label>
                    <span id={hintId} className="text-xs text-muted-foreground">
                        Envoyés environ 24 h avant chaque séance, si les rappels sont activés dans les paramètres.
                    </span>
                </div>
                <Switch
                    id={switchId}
                    aria-describedby={practitionerRemindersOff ? `${hintId} ${disabledHintId}` : hintId}
                    checked={reminders !== false}
                    disabled={profile === undefined || practitionerRemindersOff || setReminders.pending}
                    onCheckedChange={(checked) => void onCheckedChange(checked)}
                />
            </div>
            {practitionerRemindersOff && (
                // Même style que PractitionerProfileBanner (facturation/components).
                <div className="flex items-start gap-3 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-foreground">
                    {/* mt-0.5 : centre l'icône (16 px) sur la première ligne de texte (20 px). */}
                    <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
                        <p id={disabledHintId} className="min-w-0 flex-1 basis-60">
                            Les rappels de séance sont désactivés dans les paramètres : aucun rappel n&apos;est envoyé.
                        </p>
                        <Link href="/settings" className="font-medium underline underline-offset-4 hover:opacity-80">
                            Activer les rappels
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
