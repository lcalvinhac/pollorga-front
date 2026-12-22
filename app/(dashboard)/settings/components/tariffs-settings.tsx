"use client";

import { useId, useState } from "react";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { Archive, ChevronDown, Pencil, Plus, RotateCcw, X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { convexErrorMessage } from "@/lib/convex-error";
import { formatEuros } from "@/lib/billing";
import {
    NEW_PATIENT_SEANCE_COUNT_MAX,
    TARIFF_CATEGORIES,
    TARIFF_CATEGORY_LABELS,
    isTariffCategory,
    newPatientSeanceCountOf,
    type TariffCategory,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type TariffListRow = FunctionReturnType<typeof api.tariffs.list>[number];

/** Clé React et identifiant d'édition d'une ligne : son type et sa durée (voir tariffs.upsert). */
const rowKey = (row: { type: string; duration?: number }) => `${row.type}\u0000${row.duration ?? ""}`;

/** Montant saisi ("26", "22,50") en euros, ou `null` s'il n'est pas un nombre positif. */
function parsePrice(value: string): number | null {
    const normalized = value.trim().replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
    return Number(normalized);
}

/** Durée saisie en minutes, ou `null` si ce n'est pas un entier positif. */
function parseDuration(value: string): number | null {
    const normalized = value.trim();
    if (!/^\d+$/.test(normalized)) return null;
    const minutes = Number(normalized);
    return minutes > 0 ? minutes : null;
}

const priceToInput = (price: number) => String(price).replace(".", ",");

/** Choix de la catégorie d'un type de séance (étape F2.4) : elle donne sa couleur dans l'agenda. */
const CategorySelect = ({
    value,
    onChange,
    ...props
}: Omit<React.ComponentProps<typeof NativeSelect>, "value" | "onChange"> & {
    value: TariffCategory;
    onChange: (category: TariffCategory) => void;
}) => (
    <NativeSelect
        {...props}
        value={value}
        onChange={(e) => {
            if (isTariffCategory(e.target.value)) onChange(e.target.value);
        }}
    >
        {TARIFF_CATEGORIES.map((category) => (
            <option key={category} value={category}>{TARIFF_CATEGORY_LABELS[category]}</option>
        ))}
    </NativeSelect>
);

/** Ligne du tableau, en lecture ou en modification des prix. */
const TariffRow = ({ row }: { row: TariffListRow }) => {
    const [editing, setEditing] = useState(false);
    const [priceNew, setPriceNew] = useState("");
    const [priceRegular, setPriceRegular] = useState("");
    const [category, setCategory] = useState<TariffCategory>(row.category);
    const upsert = useApiMutation(api.tariffs.upsert);
    const archive = useApiMutation(api.tariffs.archive);
    const pending = upsert.pending || archive.pending;
    const label = `${row.type}${row.duration !== undefined ? ` ${row.duration} min` : ""}`;

    const startEditing = () => {
        setPriceNew(priceToInput(row.priceNew));
        setPriceRegular(priceToInput(row.priceRegular));
        setCategory(row.category);
        setEditing(true);
    };

    const save = async () => {
        const parsedNew = parsePrice(priceNew);
        const parsedRegular = parsePrice(priceRegular);
        if (parsedNew === null || parsedRegular === null) {
            toast.error("Indiquez des prix en euros, par exemple 26 ou 22,50");
            return;
        }
        try {
            await upsert.mutate({
                type: row.type,
                category,
                entries: [{ duration: row.duration, priceNew: parsedNew, priceRegular: parsedRegular }],
            });
            toast.success(`Tarif « ${label} » enregistré`);
            setEditing(false);
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le tarif n'a pas pu être enregistré. Réessayez."));
        }
    };

    const toggleArchived = async () => {
        const archived = !row.archived;
        try {
            await archive.mutate({ type: row.type, duration: row.duration, archived });
            toast.success(archived ? `Tarif « ${label} » archivé` : `Tarif « ${label} » rétabli`);
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le tarif n'a pas pu être modifié. Réessayez."));
        }
    };

    return (
        <TableRow className={cn(row.archived && "text-muted-foreground")}>
            <TableCell>
                <span className="flex items-center gap-2">
                    {row.type}
                    {row.archived && <Badge variant="neutral">Archivé</Badge>}
                </span>
            </TableCell>
            <TableCell className="tabular">{row.duration !== undefined ? `${row.duration} min` : "Forfait"}</TableCell>
            {editing ? (
                <>
                    <TableCell>
                        <CategorySelect
                            aria-label={`Catégorie, ${row.type}`}
                            className="w-28"
                            value={category}
                            disabled={pending}
                            onChange={setCategory}
                        />
                    </TableCell>
                    <TableCell>
                        <Input
                            aria-label={`Prix nouveau patient, ${label}`}
                            inputMode="decimal"
                            className="h-8 w-24"
                            value={priceNew}
                            disabled={pending}
                            onChange={(e) => setPriceNew(e.target.value)}
                        />
                    </TableCell>
                    <TableCell>
                        <Input
                            aria-label={`Prix patient suivi, ${label}`}
                            inputMode="decimal"
                            className="h-8 w-24"
                            value={priceRegular}
                            disabled={pending}
                            onChange={(e) => setPriceRegular(e.target.value)}
                        />
                    </TableCell>
                    <TableCell>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="link" size="sm" disabled={pending} onClick={() => setEditing(false)}>
                                Annuler
                            </Button>
                            <Button type="button" size="sm" disabled={pending} onClick={() => void save()}>
                                Enregistrer
                            </Button>
                        </div>
                    </TableCell>
                </>
            ) : (
                <>
                    <TableCell>{TARIFF_CATEGORY_LABELS[row.category]}</TableCell>
                    <TableCell className="tabular">{formatEuros(row.priceNew)}</TableCell>
                    <TableCell className="tabular">{formatEuros(row.priceRegular)}</TableCell>
                    <TableCell>
                        <div className="flex justify-end gap-1">
                            {!row.archived && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Modifier les prix de ${label}`}
                                    title="Modifier les prix"
                                    disabled={pending}
                                    onClick={startEditing}
                                >
                                    <Pencil />
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={row.archived ? `Rétablir ${label}` : `Archiver ${label}`}
                                title={row.archived ? "Rétablir" : "Archiver"}
                                disabled={pending}
                                onClick={() => void toggleArchived()}
                            >
                                {row.archived ? <RotateCcw /> : <Archive />}
                            </Button>
                        </div>
                    </TableCell>
                </>
            )}
        </TableRow>
    );
};

type Pricing = "flat" | "duration";
type EntryInput = { id: number; duration: string; priceNew: string; priceRegular: string };

const emptyEntry = (id: number): EntryInput => ({ id, duration: "", priceNew: "", priceRegular: "" });

/**
 * Formulaire d'ajout d'un type de séance, au forfait ou avec une ou plusieurs durées.
 * `categories` : catégorie de chaque type actif, reprise quand le libellé saisi en est un.
 */
const AddTariffForm = ({ categories }: { categories: ReadonlyMap<string, TariffCategory> }) => {
    const formId = useId();
    const [type, setType] = useState("");
    const [pricing, setPricing] = useState<Pricing>("duration");
    const [category, setCategory] = useState<TariffCategory>("suivi");
    const [entries, setEntries] = useState<EntryInput[]>([emptyEntry(0)]);
    const [nextId, setNextId] = useState(1);
    const upsert = useApiMutation(api.tariffs.upsert);

    const updateEntry = (id: number, field: keyof Omit<EntryInput, "id">, value: string) => {
        setEntries((current) => current.map((entry) => (entry.id === id ? { ...entry, [field]: value } : entry)));
    };

    const addEntry = () => {
        setEntries((current) => [...current, emptyEntry(nextId)]);
        setNextId((id) => id + 1);
    };

    const reset = () => {
        setType("");
        setEntries([emptyEntry(nextId)]);
        setNextId((id) => id + 1);
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!type.trim()) {
            toast.error("Indiquez le type de séance");
            return;
        }
        const used = pricing === "flat" ? entries.slice(0, 1) : entries;
        const parsed = [];
        for (const entry of used) {
            const priceNew = parsePrice(entry.priceNew);
            const priceRegular = parsePrice(entry.priceRegular);
            if (priceNew === null || priceRegular === null) {
                toast.error("Indiquez des prix en euros, par exemple 26 ou 22,50");
                return;
            }
            if (pricing === "flat") {
                parsed.push({ priceNew, priceRegular });
                continue;
            }
            const duration = parseDuration(entry.duration);
            if (duration === null) {
                toast.error("Indiquez une durée en minutes, par exemple 60");
                return;
            }
            parsed.push({ duration, priceNew, priceRegular });
        }
        try {
            await upsert.mutate({ type, category, entries: parsed });
            toast.success(`Tarifs « ${type.trim()} » enregistrés`);
            reset();
        } catch (error) {
            toast.error(convexErrorMessage(error, "Les tarifs n'ont pas pu être enregistrés. Réessayez."));
        }
    };

    const visibleEntries = pricing === "flat" ? entries.slice(0, 1) : entries;

    return (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold">Ajouter un type de séance</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="flex flex-col gap-1">
                    <Label htmlFor={`${formId}-type`} className="text-xs font-normal">Type de séance</Label>
                    {/* L'indicateur natif du datalist reste cliquable mais invisible, sous le même chevron que les autres listes. */}
                    <div className="relative">
                        <Input
                            id={`${formId}-type`}
                            list={`${formId}-types`}
                            maxLength={60}
                            placeholder="Séance de groupe"
                            value={type}
                            disabled={upsert.pending}
                            className="[&::-webkit-calendar-picker-indicator]:opacity-0"
                            onChange={(e) => {
                                setType(e.target.value);
                                const existing = categories.get(e.target.value.trim().replace(/\s+/g, " "));
                                if (existing) setCategory(existing);
                            }}
                        />
                        <ChevronDown
                            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50"
                            aria-hidden="true"
                        />
                    </div>
                    <datalist id={`${formId}-types`}>
                        {Array.from(categories.keys()).map((existing) => (
                            <option key={existing} value={existing} />
                        ))}
                    </datalist>
                    <span className="text-xs text-muted-foreground">
                        Un type existant reçoit les durées saisies en plus des siennes.
                    </span>
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor={`${formId}-pricing`} className="text-xs font-normal">Tarification</Label>
                    <NativeSelect
                        id={`${formId}-pricing`}
                        value={pricing}
                        disabled={upsert.pending}
                        onChange={(e) => setPricing(e.target.value === "flat" ? "flat" : "duration")}
                    >
                        <option value="duration">Prix par durée</option>
                        <option value="flat">Prix forfaitaire</option>
                    </NativeSelect>
                </div>
                <div className="flex flex-col gap-1">
                    <Label htmlFor={`${formId}-category`} className="text-xs font-normal">Catégorie</Label>
                    <CategorySelect
                        id={`${formId}-category`}
                        aria-describedby={`${formId}-category-hint`}
                        value={category}
                        disabled={upsert.pending}
                        onChange={setCategory}
                    />
                    <span id={`${formId}-category-hint`} className="text-xs text-muted-foreground">
                        Couleur dans l&apos;agenda : bleu pour un bilan, or pour un suivi. Vaut pour toutes les durées du type.
                    </span>
                </div>
            </div>
            <div className="flex flex-col gap-3">
                {visibleEntries.map((entry, index) => (
                    <fieldset key={entry.id} className="flex flex-wrap items-end gap-3">
                        <legend className="sr-only">
                            {pricing === "flat" ? "Prix forfaitaire" : `Durée ${index + 1}`}
                        </legend>
                        {pricing === "duration" && (
                            <div className="flex flex-col gap-1">
                                <Label htmlFor={`${formId}-duration-${entry.id}`} className="text-xs font-normal">Durée (min)</Label>
                                <Input
                                    id={`${formId}-duration-${entry.id}`}
                                    inputMode="numeric"
                                    className="w-24"
                                    placeholder="60"
                                    value={entry.duration}
                                    disabled={upsert.pending}
                                    onChange={(e) => updateEntry(entry.id, "duration", e.target.value)}
                                />
                            </div>
                        )}
                        <div className="flex flex-col gap-1">
                            <Label htmlFor={`${formId}-new-${entry.id}`} className="text-xs font-normal">Nouveau patient (€)</Label>
                            <Input
                                id={`${formId}-new-${entry.id}`}
                                inputMode="decimal"
                                className="w-32"
                                placeholder="40"
                                value={entry.priceNew}
                                disabled={upsert.pending}
                                onChange={(e) => updateEntry(entry.id, "priceNew", e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label htmlFor={`${formId}-regular-${entry.id}`} className="text-xs font-normal">Patient suivi (€)</Label>
                            <Input
                                id={`${formId}-regular-${entry.id}`}
                                inputMode="decimal"
                                className="w-32"
                                placeholder="37"
                                value={entry.priceRegular}
                                disabled={upsert.pending}
                                onChange={(e) => updateEntry(entry.id, "priceRegular", e.target.value)}
                            />
                        </div>
                        {pricing === "duration" && entries.length > 1 && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Retirer la durée ${index + 1}`}
                                disabled={upsert.pending}
                                onClick={() => setEntries((current) => current.filter((other) => other.id !== entry.id))}
                            >
                                <X />
                            </Button>
                        )}
                    </fieldset>
                ))}
            </div>
            <div className="flex flex-wrap justify-between gap-3">
                {pricing === "duration" ? (
                    <Button type="button" variant="outline" disabled={upsert.pending} onClick={addEntry}>
                        <Plus />
                        Ajouter une durée
                    </Button>
                ) : (
                    <span />
                )}
                <Button type="submit" disabled={upsert.pending}>
                    Enregistrer
                </Button>
            </div>
        </form>
    );
};

/** Nombre de premières séances d'un patient facturées au tarif « nouveau patient ». */
const NewPatientCountSetting = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const inputId = useId();
    const hintId = useId();
    const current = newPatientSeanceCountOf(profile);
    const [value, setValue] = useState(String(current));
    const setCount = useApiMutation(api.practitioners.set_new_patient_seance_count);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const normalized = value.trim();
        const count = Number(normalized);
        if (!/^\d+$/.test(normalized) || count > NEW_PATIENT_SEANCE_COUNT_MAX) {
            toast.error(`Indiquez un nombre entier entre 0 et ${NEW_PATIENT_SEANCE_COUNT_MAX}`);
            return;
        }
        try {
            await setCount.mutate({ newPatientSeanceCount: count });
            toast.success("Réglage enregistré");
        } catch (error) {
            toast.error(convexErrorMessage(error, "Le réglage n'a pas pu être enregistré. Réessayez."));
        }
    };

    return (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
                <Label htmlFor={inputId}>Séances au tarif « nouveau patient »</Label>
                <span id={hintId} className="max-w-md text-xs text-muted-foreground">
                    {profile
                        ? "Nombre de premières séances d'un patient facturées au prix « nouveau patient », tous types confondus. Les séances annulées ne comptent pas."
                        : "Enregistrez d'abord votre profil pour modifier ce réglage."}
                </span>
            </div>
            <div className="flex items-center gap-2">
                <Input
                    id={inputId}
                    aria-describedby={hintId}
                    inputMode="numeric"
                    className="w-20"
                    value={value}
                    disabled={!profile || setCount.pending}
                    onChange={(e) => setValue(e.target.value)}
                />
                <Button type="submit" variant="outline" disabled={!profile || setCount.pending || value.trim() === String(current)}>
                    Enregistrer
                </Button>
            </div>
        </form>
    );
};

/**
 * Section « Tarifs » des paramètres (étape F2.3 de docs/feature-proposals.md) : prix par type
 * et par durée, ajout d'un type, archivage, et nombre de séances au tarif « nouveau patient ».
 * Étape F2.4 : catégorie de chaque type (bilan ou suivi), et un type actif est réservable.
 */
export const TariffsSettings = ({ profile }: { profile: Doc<"practitioners"> | null }) => {
    const tariffs = useQuery(api.tariffs.list, {});

    if (tariffs === undefined) {
        return (
            <div className="flex flex-col gap-4" aria-busy="true" aria-label="Chargement des tarifs">
                <Skeleton />
                <Skeleton />
                <Skeleton />
            </div>
        );
    }

    const categories = new Map(tariffs.filter((row) => !row.archived).map((row) => [row.type, row.category] as const));

    return (
        <div className="flex flex-col gap-6">
            <p className="text-sm text-muted-foreground">
                Un tarif modifié s&apos;applique aux séances pas encore facturées, et aux prochaines factures.
                Un tarif archivé n&apos;est plus proposé, mais tarife toujours les séances déjà prises.
            </p>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Type</TableHead>
                        <TableHead>Durée</TableHead>
                        <TableHead>Catégorie</TableHead>
                        <TableHead>Nouveau patient</TableHead>
                        <TableHead>Patient suivi</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {tariffs.map((row) => (
                        <TariffRow key={rowKey(row)} row={row} />
                    ))}
                </TableBody>
            </Table>
            <AddTariffForm categories={categories} />
            <div className="border-t border-border pt-6">
                {/* Remonté quand le profil change, pour repartir de la valeur enregistrée. */}
                <NewPatientCountSetting key={newPatientSeanceCountOf(profile)} profile={profile} />
            </div>
        </div>
    );
};
