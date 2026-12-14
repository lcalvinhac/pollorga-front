"use client";

import { useCallback, useState } from "react";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import {
    validatePractitionerFields,
    type PractitionerFieldErrors,
    type PractitionerFields,
} from "@/convex/lib/practitionerValidation";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FieldError } from "@/components/field-error";

const FIELDS = [
    { name: "name", label: "Nom affiché", type: "text", placeholder: "Prénom Nom", hint: "Signe vos factures et vos e-mails." },
    { name: "profession", label: "Profession", type: "text", placeholder: "Psychomotricien", hint: "Affichée sous votre nom sur les factures." },
    { name: "contactEmail", label: "E-mail de contact", type: "email", placeholder: "vous@exemple.fr", hint: "Les patients qui répondent à un e-mail de facturation vous écrivent à cette adresse." },
] as const satisfies readonly { name: keyof PractitionerFields; label: string; type: string; placeholder: string; hint: string }[];

const EMPTY_PROFILE: PractitionerFields = { name: "", profession: "", contactEmail: "" };

/** Formulaire du profil praticien ; `profile` initialise les champs. */
const PractitionerForm = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const [values, setValues] = useState<PractitionerFields>(
        profile ? { name: profile.name, profession: profile.profession, contactEmail: profile.contactEmail } : EMPTY_PROFILE
    );
    const [errors, setErrors] = useState<PractitionerFieldErrors>({});
    const upsert = useApiMutation(api.practitioners.upsert);

    const handleChange = useCallback((field: keyof PractitionerFields, value: string) => {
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
            toast.error(convexErrorMessage(error, "Le profil n'a pas pu être enregistré..."));
        }
    };

    return (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
            {FIELDS.map(({ name, label, type, placeholder, hint }) => {
                const errorId = `${name}-error`;
                const hintId = `${name}-hint`;
                return (
                    <div key={name} className="flex flex-col gap-1">
                        <Label htmlFor={name} className="text-xs font-normal">{label}</Label>
                        <Input
                            id={name}
                            name={name}
                            type={type}
                            required
                            maxLength={100}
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

export default function SettingsPage() {
    const profile = useQuery(api.practitioners.get, {});

    return (
        <div className="flex h-full flex-col gap-6 p-8">
            <PageHeader
                title="Paramètres"
                description="Votre profil de praticien, utilisé sur les factures et les e-mails envoyés aux patients."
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
        </div>
    );
}
