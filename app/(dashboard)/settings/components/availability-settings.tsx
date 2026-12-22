"use client";

import { useId, useState } from "react";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import {
    UNAVAILABILITY_LABEL_MAX,
    WEEKDAYS,
    WEEKDAY_LABELS,
    unavailabilityError,
    workingHoursError,
    type Weekday,
    type WorkingHours,
} from "@/convex/lib/unavailability";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { formatDate, formatDateToFrLocale } from "@/lib/utils";
import DateSelect from "@/components/date-select";
import { FieldError } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";

/** Heures proposées, au quart d'heure, de 07:00 à 21:00 (la grille de l'agenda va de 08:00 à 21:00). */
const TIME_OPTIONS = Array.from({ length: (21 - 7) * 4 + 1 }, (_, i) => {
    const minutes = 7 * 60 + i * 15;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
});

type DayHours = { open: boolean; start: string; end: string };

/** Proposition quand aucun horaire n'est enregistré : du lundi au vendredi, 09:00-19:00. */
const DEFAULT_DAY_HOURS = (weekday: Weekday): DayHours => ({ open: weekday <= 5, start: "09:00", end: "19:00" });

const toDayHours = (workingHours: WorkingHours | undefined): Record<Weekday, DayHours> =>
    Object.fromEntries(
        WEEKDAYS.map((weekday) => {
            if (!workingHours) return [weekday, DEFAULT_DAY_HOURS(weekday)];
            const range = workingHours.find((hours) => hours.weekday === weekday);
            return [weekday, range ? { open: true, start: range.start, end: range.end } : { ...DEFAULT_DAY_HOURS(weekday), open: false }];
        }),
    ) as Record<Weekday, DayHours>;

/**
 * Horaires d'ouverture (étape F4.2) : une plage par jour. Hors de ces plages, l'agenda est ombré
 * et la modale de séance avertit, sans bloquer. Portés par le profil, comme les autres réglages.
 */
const WorkingHoursSettings = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const hintId = useId();
    const [days, setDays] = useState(() => toDayHours(profile?.workingHours));
    const setWorkingHours = useApiMutation(api.practitioners.set_working_hours);
    const disabled = !profile || setWorkingHours.pending;

    const update = (weekday: Weekday, change: Partial<DayHours>) =>
        setDays((current) => ({ ...current, [weekday]: { ...current[weekday], ...change } }));

    const save = async () => {
        const workingHours: WorkingHours = WEEKDAYS.filter((weekday) => days[weekday].open).map((weekday) => ({
            weekday,
            start: days[weekday].start,
            end: days[weekday].end,
        }));
        const error = workingHoursError(workingHours);
        if (error) {
            toast.error(error);
            return;
        }
        try {
            await setWorkingHours.mutate({ workingHours });
            toast.success("Horaires d'ouverture enregistrés");
        } catch (err) {
            toast.error(convexErrorMessage(err, "Les horaires n'ont pas pu être enregistrés. Réessayez."));
        }
    };

    const clear = async () => {
        try {
            await setWorkingHours.mutate({ workingHours: null });
            setDays(toDayHours(undefined));
            toast.success("Horaires d'ouverture retirés");
        } catch (err) {
            toast.error(convexErrorMessage(err, "Les horaires n'ont pas pu être retirés. Réessayez."));
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium">Horaires d&apos;ouverture</h3>
                <span id={hintId} className="text-xs text-muted-foreground">
                    {!profile
                        ? "Enregistrez d'abord votre profil pour modifier ce réglage."
                        : profile.workingHours
                            ? "En dehors de ces horaires, l'agenda est grisé et la prise de séance affiche un avertissement, sans l'empêcher."
                            : "Aucun horaire enregistré : rien n'est grisé dans l'agenda. Cochez vos jours d'ouverture puis enregistrez."}
                </span>
            </div>
            <ul className="flex flex-col gap-2" aria-describedby={hintId}>
                {WEEKDAYS.map((weekday) => {
                    const day = days[weekday];
                    const checkboxId = `working-day-${weekday}`;
                    const label = WEEKDAY_LABELS[weekday];
                    return (
                        <li key={weekday} className="grid grid-cols-[7rem_1fr_1fr] items-center gap-3">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id={checkboxId}
                                    checked={day.open}
                                    disabled={disabled}
                                    onCheckedChange={(checked) => update(weekday, { open: checked === true })}
                                />
                                <Label htmlFor={checkboxId} className="font-normal">{label}</Label>
                            </div>
                            <NativeSelect
                                aria-label={`${label}, ouverture`}
                                value={day.start}
                                disabled={disabled || !day.open}
                                onChange={(e) => update(weekday, { start: e.target.value })}
                            >
                                {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
                            </NativeSelect>
                            <NativeSelect
                                aria-label={`${label}, fermeture`}
                                value={day.end}
                                disabled={disabled || !day.open}
                                onChange={(e) => update(weekday, { end: e.target.value })}
                            >
                                {TIME_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
                            </NativeSelect>
                        </li>
                    );
                })}
            </ul>
            <div className="flex justify-end gap-2">
                {profile?.workingHours && (
                    <Button variant="link" disabled={disabled} onClick={() => void clear()}>
                        Retirer les horaires
                    </Button>
                )}
                <Button disabled={disabled} onClick={() => void save()}>
                    Enregistrer les horaires
                </Button>
            </div>
        </div>
    );
};

/** Ligne d'une fermeture, avec sa suppression. */
const ClosureRow = ({ closure }: { closure: Doc<"unavailability"> }) => {
    const remove = useApiMutation(api.unavailability.remove);
    const dates = closure.from === closure.to
        ? `Le ${formatDateToFrLocale(closure.from)}`
        : `Du ${formatDateToFrLocale(closure.from)} au ${formatDateToFrLocale(closure.to)}`;

    const onRemove = async (id: Id<"unavailability">) => {
        try {
            await remove.mutate({ id });
            toast.success("Fermeture supprimée");
        } catch (err) {
            toast.error(convexErrorMessage(err, "La fermeture n'a pas pu être supprimée. Réessayez."));
        }
    };

    return (
        <li className="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-sm">
            <span className="min-w-0">
                <span className="tabular">{dates}</span>
                <span className="text-muted-foreground"> · {closure.label}</span>
            </span>
            <Button
                variant="ghost"
                size="icon"
                aria-label={`Supprimer la fermeture : ${dates}, ${closure.label}`}
                disabled={remove.pending}
                onClick={() => void onRemove(closure._id)}
            >
                <Trash2 />
            </Button>
        </li>
    );
};

/**
 * Fermetures du cabinet (étape F4.2) : jours entiers, ombrés dans l'agenda. Une récurrence de
 * séances saute ces jours. Seules les fermetures en cours ou à venir sont listées.
 */
const ClosuresSettings = () => {
    const fromLabelId = useId();
    const toLabelId = useId();
    const labelId = useId();
    const [today] = useState(() => formatDate(new Date()));
    const closures = useQuery(api.unavailability.list, { from: today });
    const create = useApiMutation(api.unavailability.create);
    const [from, setFrom] = useState<string | undefined>();
    const [to, setTo] = useState<string | undefined>();
    // « Au » partiellement rempli : ne pas le prendre pour « un seul jour ».
    const [toIncomplete, setToIncomplete] = useState(false);
    // Change de valeur pour remonter le sélecteur « Au » et vider sa saisie partielle.
    const [toResetKey, setToResetKey] = useState(0);

    const clearTo = () => {
        setTo(undefined);
        setToIncomplete(false);
        setToResetKey((key) => key + 1);
        setError(undefined);
    };
    const [label, setLabel] = useState("");
    const [error, setError] = useState<string | undefined>();

    const currentYear = new Date().getFullYear();

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!from) {
            setError("Choisissez le premier jour de fermeture");
            return;
        }
        if (toIncomplete) {
            setError("Complétez la date de fin, ou effacez-la pour un seul jour");
            return;
        }
        // Sans date de fin : un seul jour.
        const period = { from, to: to ?? from, label };
        const message = unavailabilityError(period);
        setError(message ?? undefined);
        if (message) return;
        try {
            await create.mutate(period);
            toast.success("Fermeture ajoutée");
            setFrom(undefined);
            clearTo();
            setLabel("");
        } catch (err) {
            toast.error(convexErrorMessage(err, "La fermeture n'a pas pu être ajoutée. Réessayez."));
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h3 className="text-sm font-medium">Fermetures</h3>
                <span className="text-xs text-muted-foreground">
                    Congés, jours fériés, formation : ces jours sont grisés dans l&apos;agenda, et une séance récurrente les saute.
                </span>
            </div>
            {closures === undefined ? (
                <Skeleton aria-busy="true" aria-label="Chargement des fermetures" />
            ) : closures.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune fermeture à venir.</p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {closures.map((closure) => <ClosureRow key={closure._id} closure={closure} />)}
                </ul>
            )}
            <form onSubmit={(e) => void onSubmit(e)} noValidate className="flex flex-col gap-3 rounded-md border p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                        <Label id={fromLabelId} className="text-xs font-normal">Du</Label>
                        <DateSelect
                            labelledBy={fromLabelId}
                            value={from}
                            minYear={currentYear - 1}
                            maxYear={currentYear + 2}
                            onChange={(date) => {
                                setFrom(date ? formatDate(date) : undefined);
                                setError(undefined);
                            }}
                        />
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label id={toLabelId} className="text-xs font-normal">Au (inclus, facultatif pour un seul jour)</Label>
                        <DateSelect
                            key={toResetKey}
                            labelledBy={toLabelId}
                            value={to}
                            minYear={currentYear - 1}
                            maxYear={currentYear + 2}
                            onChange={(date) => {
                                setTo(date ? formatDate(date) : undefined);
                                setError(undefined);
                            }}
                            onIncompleteChange={(incomplete) => {
                                setToIncomplete(incomplete);
                                setError(undefined);
                            }}
                        />
                        {(to || toIncomplete) && (
                            <Button type="button" variant="link" className="h-auto self-start p-0 text-xs" onClick={clearTo}>
                                Effacer la date de fin
                            </Button>
                        )}
                    </div>
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor={labelId} className="text-xs font-normal">Motif</Label>
                    <Input
                        id={labelId}
                        value={label}
                        maxLength={UNAVAILABILITY_LABEL_MAX}
                        placeholder="Congés"
                        disabled={create.pending}
                        onChange={(e) => {
                            setLabel(e.target.value);
                            setError(undefined);
                        }}
                    />
                </div>
                <FieldError message={error} />
                <div className="flex justify-end">
                    <Button type="submit" disabled={create.pending}>Ajouter la fermeture</Button>
                </div>
            </form>
        </div>
    );
};

/** Section « Horaires et fermetures » de Paramètres (étape F4.2). */
export const AvailabilitySettings = ({ profile }: { profile: Doc<"practitioners"> | null }) => (
    <div className="flex flex-col gap-8">
        <WorkingHoursSettings profile={profile} />
        <ClosuresSettings />
    </div>
);
