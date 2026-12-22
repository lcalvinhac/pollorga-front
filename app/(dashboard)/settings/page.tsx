"use client";

import { useCallback, useId, useState } from "react";
import { useQuery } from "convex/react";
import { UserButton } from "@clerk/nextjs";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import {
    validatePractitionerFields,
    type PractitionerFieldErrors,
    type PractitionerFields,
} from "@/convex/lib/practitionerValidation";
import {
    DEFAULT_TIME_ZONE,
    TIME_ZONES,
    TIME_ZONE_LABELS,
    isTimeZone,
} from "@/convex/lib/timeZone";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { NativeSelect } from "@/components/ui/native-select";
import { FieldError } from "@/components/field-error";
import { TariffsSettings } from "./components/tariffs-settings";
import { AvailabilitySettings } from "./components/availability-settings";

/** Valeurs du formulaire : un champ facultatif non renseigné vaut "". */
type FormValues = Required<PractitionerFields>;

const FIELDS = [
    { name: "name", label: "Nom affiché", type: "text", required: true, maxLength: 100, placeholder: "Prénom Nom", hint: "Signe vos factures et vos e-mails." },
    { name: "profession", label: "Profession", type: "text", required: true, maxLength: 100, placeholder: "Psychomotricien", hint: "Affichée sous votre nom sur les factures." },
    { name: "contactEmail", label: "E-mail de contact", type: "email", required: true, maxLength: 100, placeholder: "vous@exemple.fr", hint: "Les patients qui répondent à un e-mail de facturation vous écrivent à cette adresse." },
    { name: "siret", label: "SIRET (facultatif)", type: "text", required: false, maxLength: 20, placeholder: "123 456 789 00012", hint: "14 chiffres, imprimés sur vos factures." },
    { name: "adeliOrRpps", label: "N° ADELI ou RPPS (facultatif)", type: "text", required: false, maxLength: 20, placeholder: "123456789", hint: "ADELI : 9 chiffres ; RPPS : 11 chiffres. Imprimé sur vos factures." },
    { name: "address", label: "Adresse du cabinet (facultatif)", type: "text", required: false, maxLength: 200, placeholder: "12 rue de la Paix, 75002 Paris", hint: "Imprimée sur vos factures." },
] as const satisfies readonly { name: keyof FormValues; label: string; type: string; required: boolean; maxLength: number; placeholder: string; hint: string }[];

const EMPTY_PROFILE: FormValues = { name: "", profession: "", contactEmail: "", siret: "", adeliOrRpps: "", address: "" };

/** Formulaire du profil praticien ; `profile` initialise les champs. */
const PractitionerForm = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const [values, setValues] = useState<FormValues>(
        profile
            ? {
                  name: profile.name,
                  profession: profile.profession,
                  contactEmail: profile.contactEmail,
                  siret: profile.siret ?? "",
                  adeliOrRpps: profile.adeliOrRpps ?? "",
                  address: profile.address ?? "",
              }
            : EMPTY_PROFILE
    );
    const [errors, setErrors] = useState<PractitionerFieldErrors>({});
    const upsert = useApiMutation(api.practitioners.upsert);

    const handleChange = useCallback((field: keyof FormValues, value: string) => {
        setValues((current) => ({ ...current, [field]: value }));
        // Un champ modifié efface son message d'erreur.
        setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));
    }, []);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const fieldErrors = validatePractitionerFields(values);
        setErrors(fieldErrors);
        const firstError = Object.values(fieldErrors)[0];
        if (firstError) {
            toast.error(firstError);
            return;
        }

        try {
            await upsert.mutate(values);
            toast.success("Profil enregistré");
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le profil n'a pas pu être enregistré. Réessayez."));
        }
    };

    return (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
            {FIELDS.map(({ name, label, type, required, maxLength, placeholder, hint }) => {
                const errorId = `${name}-error`;
                const hintId = `${name}-hint`;
                return (
                    <div key={name} className="flex flex-col gap-1">
                        <Label htmlFor={name} className="text-xs font-normal">{label}</Label>
                        <Input
                            id={name}
                            name={name}
                            type={type}
                            required={required}
                            maxLength={maxLength}
                            disabled={upsert.pending}
                            placeholder={placeholder}
                            value={values[name]}
                            aria-invalid={!!errors[name]}
                            aria-describedby={errors[name] ? `${hintId} ${errorId}` : hintId}
                            onChange={(e) => handleChange(name, e.target.value)}
                        />
                        <span id={hintId} className="text-xs text-muted-foreground">{hint}</span>
                        <FieldError id={errorId} message={errors[name]} />
                    </div>
                );
            })}
            <div className="flex justify-end">
                <Button type="submit" disabled={upsert.pending}>
                    Enregistrer
                </Button>
            </div>
        </form>
    );
};

/**
 * Réglage de facturation (étape F1.2) : facturer ou non les absences non excusées.
 * Porté par le profil : désactivé tant que le profil n'est pas enregistré.
 */
const BillingSettings = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const switchId = useId();
    const hintId = useId();
    const setBillMissed = useApiMutation(api.practitioners.set_bill_missed_seances);

    const onCheckedChange = async (checked: boolean) => {
        try {
            await setBillMissed.mutate({ billMissedSeances: checked });
            toast.success(checked ? "Les absences non excusées seront facturées" : "Les absences non excusées ne seront plus facturées");
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le réglage n'a pas pu être enregistré. Réessayez."));
        }
    };

    return (
        <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
                <Label htmlFor={switchId}>Facturer les absences non excusées</Label>
                <span id={hintId} className="text-xs text-muted-foreground">
                    {profile
                        ? "Une séance marquée « Absence non excusée » dans l'agenda est comptée dans la facturation et apparaît sur la facture. Les séances annulées ne sont jamais facturées."
                        : "Enregistrez d'abord votre profil pour modifier ce réglage."}
                </span>
            </div>
            <Switch
                id={switchId}
                aria-describedby={hintId}
                checked={profile?.billMissedSeances === true}
                disabled={!profile || setBillMissed.pending}
                onCheckedChange={(checked) => void onCheckedChange(checked)}
            />
        </div>
    );
};

/**
 * Rappels de séance par e-mail (étape F4.1), désactivés par défaut. Envoyés environ 24 h avant
 * chaque séance non annulée, sauf aux patients désinscrits depuis leur dossier.
 */
const ReminderSettings = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const switchId = useId();
    const hintId = useId();
    const timeZoneId = useId();
    const timeZoneHintId = useId();
    const setReminders = useApiMutation(api.practitioners.set_seance_reminders);
    const setTimeZone = useApiMutation(api.practitioners.set_time_zone);

    const onCheckedChange = async (checked: boolean) => {
        try {
            await setReminders.mutate({ seanceReminders: checked });
            // Premier réglage : le fuseau du navigateur s'il est dans la liste (ex. La Réunion),
            // pour que les heures des séances ne soient pas lues à l'heure de Paris par défaut.
            if (checked && profile && profile.timeZone === undefined) {
                const browserTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
                if (isTimeZone(browserTimeZone) && browserTimeZone !== DEFAULT_TIME_ZONE) {
                    await setTimeZone.mutate({ timeZone: browserTimeZone });
                }
            }
            toast.success(checked ? "Les rappels de séance sont activés" : "Les rappels de séance sont désactivés");
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le réglage n'a pas pu être enregistré. Réessayez."));
        }
    };

    const onTimeZoneChange = async (value: string) => {
        if (!isTimeZone(value)) return;
        try {
            await setTimeZone.mutate({ timeZone: value });
            toast.success("Le fuseau horaire est enregistré");
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le réglage n'a pas pu être enregistré. Réessayez."));
        }
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <Label htmlFor={switchId}>Envoyer un rappel par e-mail avant chaque séance</Label>
                    <span id={hintId} className="text-xs text-muted-foreground">
                        {profile
                            ? "Environ 24 h avant, le patient (ou son responsable légal) reçoit la date, l'heure, votre nom et votre adresse, et votre e-mail de contact pour prévenir d'un empêchement. Jamais le type de séance. Un patient peut être désinscrit depuis son dossier."
                            : "Enregistrez d'abord votre profil pour modifier ce réglage."}
                    </span>
                </div>
                <Switch
                    id={switchId}
                    aria-describedby={hintId}
                    checked={profile?.seanceReminders === true}
                    disabled={!profile || setReminders.pending || setTimeZone.pending}
                    onCheckedChange={(checked) => void onCheckedChange(checked)}
                />
            </div>
            <div className="flex flex-col gap-1">
                <Label htmlFor={timeZoneId}>Fuseau horaire du cabinet</Label>
                <NativeSelect
                    id={timeZoneId}
                    aria-describedby={timeZoneHintId}
                    value={profile?.timeZone ?? DEFAULT_TIME_ZONE}
                    disabled={!profile || setTimeZone.pending}
                    onChange={(event) => void onTimeZoneChange(event.target.value)}
                >
                    {TIME_ZONES.map((timeZone) => (
                        <option key={timeZone} value={timeZone}>
                            {TIME_ZONE_LABELS[timeZone]}
                        </option>
                    ))}
                </NativeSelect>
                <span id={timeZoneHintId} className="text-xs text-muted-foreground">
                    Les heures de vos séances sont lues dans ce fuseau pour envoyer les rappels au bon moment.
                </span>
            </div>
        </div>
    );
};

export default function SettingsPage() {
    const profile = useQuery(api.practitioners.get, {});

    return (
        <div className="flex h-full flex-col gap-6 p-8">
            <PageHeader
                title="Paramètres"
                description="Votre profil de praticien, utilisé sur les factures et les e-mails envoyés aux patients, et vos tarifs."
            />
            <Card className="w-full max-w-xl p-6">
                {profile === undefined ? (
                    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Chargement du profil">
                        <Skeleton />
                        <Skeleton />
                        <Skeleton />
                    </div>
                ) : (
                    <PractitionerForm profile={profile} />
                )}
            </Card>
            <Card className="w-full max-w-xl p-6">
                <h2 className="mb-4 text-lg font-semibold">Facturation</h2>
                {profile === undefined ? (
                    <Skeleton aria-busy="true" aria-label="Chargement des réglages" />
                ) : (
                    <BillingSettings profile={profile} />
                )}
            </Card>
            <Card className="w-full max-w-xl p-6">
                <h2 className="mb-4 text-lg font-semibold">Rappels</h2>
                {profile === undefined ? (
                    <Skeleton aria-busy="true" aria-label="Chargement des réglages" />
                ) : (
                    <ReminderSettings profile={profile} />
                )}
            </Card>
            <Card className="w-full max-w-xl p-6">
                <h2 className="mb-4 text-lg font-semibold">Horaires et fermetures</h2>
                {profile === undefined ? (
                    <Skeleton aria-busy="true" aria-label="Chargement des horaires" />
                ) : (
                    <AvailabilitySettings profile={profile} />
                )}
            </Card>
            <Card className="w-full max-w-4xl p-6">
                <h2 className="mb-4 text-lg font-semibold">Tarifs</h2>
                {profile === undefined ? (
                    <Skeleton aria-busy="true" aria-label="Chargement des tarifs" />
                ) : (
                    <TariffsSettings profile={profile} />
                )}
            </Card>
            <Card className="w-full max-w-xl p-6">
                <h2 className="mb-4 text-lg font-semibold">Compte</h2>
                <div className="flex flex-col gap-3">
                    <span className="text-xs text-muted-foreground">
                        Votre compte de connexion : ouvrez le menu pour gérer votre profil ou vous déconnecter.
                    </span>
                    <div>
                        <UserButton showName />
                    </div>
                </div>
            </Card>
        </div>
    );
}
