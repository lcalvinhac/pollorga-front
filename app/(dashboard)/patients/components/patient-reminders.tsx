"use client";

import { useId } from "react";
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
 * partent que si le praticien les a aussi activés dans les paramètres.
 */
export function PatientReminders({ patientId, reminders }: PatientRemindersProps) {
    const switchId = useId();
    const hintId = useId();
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
        <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
                <Label htmlFor={switchId}>Rappels de séance par e-mail</Label>
                <span id={hintId} className="text-xs text-muted-foreground">
                    Envoyés environ 24 h avant chaque séance, si les rappels sont activés dans les paramètres.
                </span>
            </div>
            <Switch
                id={switchId}
                aria-describedby={hintId}
                checked={reminders !== false}
                disabled={setReminders.pending}
                onCheckedChange={(checked) => void onCheckedChange(checked)}
            />
        </div>
    );
}
