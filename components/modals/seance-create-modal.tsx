import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/convex/_generated/api";
import { useSeanceModal, type RecurrenceFrequency } from "@/store/use-seance-modal";
import React, { useEffect, useMemo, useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Checkbox } from "../ui/checkbox";
import { useQuery } from "convex/react";
import { recurringDates } from "@/lib/utils";
import { convexErrorMessage } from "@/lib/convex-error";
import { BILAN_DURATION, formatSeanceDuration } from "@/lib/seance";
import type { Id } from "@/convex/_generated/dataModel";
import { useTimeSlotCheck } from "@/hooks/use-time-slot-check";
import { SeanceSlotFields } from "../seance-slot-fields";
import { TimeSlotStatus } from "../time-slot-status";
import { FieldError } from "../field-error";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn, formatDateToFrLocale } from "@/lib/utils";
import { filterPatientsBySearch } from "@/convex/lib/search";

const isRecurrenceFrequency = (value: string): value is RecurrenceFrequency =>
  value === "weekly" || value === "biweekly";

const RECURRENCE_INTERVAL_WEEKS: Record<RecurrenceFrequency, number> = { weekly: 1, biweekly: 2 };

/**
 * Durées proposées pour un type de séance (étape F2.4) : celles de ses tarifs actifs, ou
 * BILAN_DURATION seule pour un type à prix forfaitaire (`flat`), qui ne se choisit pas.
 */
type BookableType = { durations: number[]; flat: boolean };

type SeanceField = "patient" | "type" | "duration" | "date" | "time" | "recurrenceFrequency";
type SeanceFieldErrors = Partial<Record<SeanceField, string>>;

interface SeanceModalProps {
  /** Déclencheur de la modale. À omettre quand l'ouverture passe par `onOpen` du store. */
  children?: React.ReactNode;
  patientId?: Id<"patients">;
  header: string;
  description?: string;
  defaultDate?: string;  // Changed from Date to string
  defaultTime?: string;
  /**
   * Patient présélectionné, qui reste modifiable (étape F4.3 : « Proposer ce créneau » à un patient
   * de la liste d'attente). Ignoré si `patientId` est fourni.
   */
  defaultPatientId?: Id<"patients">;
  /** Transmis à DialogContent : permet de rendre le focus à un autre élément que le déclencheur. */
  onCloseAutoFocus?: (event: Event) => void;
  /** Appelé après une création réussie, avec la première séance créée (l'agenda la fait défiler à l'écran). */
  onCreated?: (seance: { date: string; time: string; duration: number }) => void;
}

const SeanceModal = ({
  children,
  patientId,
  header,
  description,
  defaultDate,
  defaultTime,
  defaultPatientId,
  onCloseAutoFocus,
  onCreated
}: SeanceModalProps) => {

  const { isOpen, onClose, onOpen, seanceInfo, setSeanceInfo} = useSeanceModal();

  const [selectedPatientId, setSelectedPatientId] = useState<Id<"patients"> | "">(patientId ?? defaultPatientId ?? "");
  // Source unique pour la date et l'heure : l'état local du modal (le store ne les porte plus).
  const [date, setDate] = useState<string | undefined>(defaultDate);
  const [time, setTime] = useState<string | undefined>(defaultTime);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceCount, setRecurrenceCount] = useState(10);
  const [errors, setErrors] = useState<SeanceFieldErrors>({});
  const [patientPickerOpen, setPatientPickerOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState("");

  // À chaque ouverture, repartir du créneau cliqué : patient (celui de la fiche, sinon celui
  // proposé depuis la liste d'attente, sinon aucun),
  // date, heure, récurrence et erreurs. Le composant reste monté entre deux ouvertures dans
  // l'agenda (un seul modal pour toute la grille). Type et durée sont remis à zéro par onClose du store.
  useEffect(() => {
    if (isOpen) {
      setSelectedPatientId(patientId ?? defaultPatientId ?? "");
      setDate(defaultDate);
      setTime(defaultTime);
      setIsRecurring(false);
      setRecurrenceCount(10);
      setErrors({});
      setPatientPickerOpen(false);
      setPatientSearch("");
    }
  }, [isOpen, patientId, defaultPatientId, defaultDate, defaultTime]);

  // Un champ modifié efface son message d'erreur.
  const clearError = (field: SeanceField) =>
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current));

  // Vérification de toutes les dates (récurrence incluse) à la soumission.
  const { mutate: checkTimeSlot } = useApiMutation(api.seance.check_time_slot);

  // Vérifie le créneau choisi par l'utilisateur (date, heure, durée) à chaque changement.
  // Si la vérification échoue, le bouton reste actif : la soumission revérifie toutes les dates.
  const timeSlot = useTimeSlotCheck({ enabled: isOpen, date, time, duration: seanceInfo.duration });

  const addSeance = useApiMutation(api.seance.create)
  const patients = useQuery(api.patients.get, { search: "" })
  const tariffs = useQuery(api.tariffs.for_pricing, {})

  // Types réservables : ceux des tarifs actifs du compte (étape F2.4), un tarif archivé n'est
  // plus proposé. Le serveur refait la vérification (assertBookable, convex/lib/tariffs.ts).
  const bookableTypes = useMemo(() => {
    const byType = new Map<string, BookableType>();
    for (const tariff of tariffs ?? []) {
      if (tariff.archived) continue;
      const entry = byType.get(tariff.type) ?? { durations: [], flat: false };
      if (tariff.duration === undefined) entry.flat = true;
      else entry.durations.push(tariff.duration);
      byType.set(tariff.type, entry);
    }
    for (const entry of byType.values()) {
      entry.durations = entry.flat ? [BILAN_DURATION] : [...new Set(entry.durations)].sort((a, b) => a - b);
    }
    return new Map([...byType].sort(([a], [b]) => a.localeCompare(b, "fr")));
  }, [tariffs]);
  const selectedType = seanceInfo.type ? bookableTypes.get(seanceInfo.type) : undefined;

  // Patients proposés : triés par nom, sans les suivis terminés, filtrés sur le prénom et le nom
  // (sans accents ni casse, même règle que la recherche de la liste des patients).
  const selectablePatients = useMemo(
    () =>
      (patients ?? [])
        .filter((patient) => patient.status !== "completed")
        .sort((a, b) => a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr")),
    [patients]
  );
  const matchingPatients = useMemo(
    () => filterPatientsBySearch(selectablePatients, patientSearch),
    [selectablePatients, patientSearch]
  );
  // Libellé lu dans la liste complète : le patient choisi reste affiché même s'il est masqué de la liste.
  const selectedPatient = patients?.find((patient) => patient._id === selectedPatientId);

  const handleTypeChange = (type: string) => {
    const bookable = bookableTypes.get(type);
    setSeanceInfo("type", bookable ? type : "");
    clearError("type");
    clearError("duration");

    // Une seule durée possible (forfait, ou un seul tarif) : elle est choisie d'office.
    const [only, ...others] = bookable?.durations ?? [];
    setSeanceInfo("duration", only !== undefined && others.length === 0 ? only : null);
  };

  const handleDurationChange = (duration: string) => {
    setSeanceInfo("duration", Number(duration));
    clearError("duration");
  };

  const handleRecurrenceFrequencyChange = (frequency: string) => {
    if (isRecurrenceFrequency(frequency)) {
      setSeanceInfo("recurrenceFrequency", frequency);
      clearError("recurrenceFrequency");
    }
  };

  const getSeancePayload = (date: string, time: string, patientId: Id<"patients">, type: string, duration: number) => {
    return {
      patientId,
      date,
      time,
      duration,
      type
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const { type, duration, recurrenceFrequency } = seanceInfo;
    const fieldErrors: SeanceFieldErrors = {};
    if (!selectedPatientId) fieldErrors.patient = "Veuillez choisir un patient";
    if (!type) fieldErrors.type = "Veuillez choisir un type de séance";
    if (!duration) fieldErrors.duration = "Veuillez choisir une durée";
    if (!date) fieldErrors.date = "Veuillez choisir une date";
    if (!time) fieldErrors.time = "Veuillez choisir une heure";
    if (isRecurring && !recurrenceFrequency) fieldErrors.recurrenceFrequency = "Veuillez choisir une fréquence";
    setErrors(fieldErrors);

    const firstError = Object.values(fieldErrors)[0];
    if (firstError) {
      toast.warning(firstError);
      return;
    }
    // Déjà vérifiés ci-dessus ; répété pour le typage.
    if (!selectedPatientId || !type || !duration || !date || !time) return;

    const errorMessage = (error: unknown) => convexErrorMessage(error, "erreur inattendue");

    try {
      const candidates = isRecurring && recurrenceFrequency
        ? recurringDates(date, RECURRENCE_INTERVAL_WEEKS[recurrenceFrequency], recurrenceCount)
        : [date];

      // 1. Vérifier TOUTES les dates avant de créer quoi que ce soit : un conflit annule l'ensemble.
      // Étape F4.2 : une récurrence saute les jours de fermeture du cabinet et les liste à la fin.
      // La première date, choisie par l'utilisateur, n'est jamais sautée (la modale affiche
      // l'avertissement quand la vérification a abouti).
      const conflicts: string[] = [];
      const skipped: string[] = [];
      const skippedNote = () => skipped.length > 0
        ? ` ${skipped.length} date(s) sautée(s), cabinet fermé : ${skipped.join(" ; ")}.`
        : "";
      const dates: string[] = [];
      for (const [index, day] of candidates.entries()) {
        const check = await checkTimeSlot({ date: day, time, duration });
        if (index > 0 && check.warning?.kind === "closed") {
          skipped.push(`${formatDateToFrLocale(day)} (${check.warning.label})`);
          continue;
        }
        dates.push(day);
        if (check.result) {
          conflicts.push(`${day} (${check.startTime}-${check.endTime}, ${check.patientName})`);
        }
      }
      if (conflicts.length > 0) {
        toast.error(`Créneau indisponible, aucune séance créée : ${conflicts.join(" ; ")}`);
        return;
      }

      // 2. Créer ; le serveur re-vérifie et lève une ConvexError en cas de conflit concurrent.
      const created: string[] = [];
      for (const day of dates) {
        try {
          await addSeance.mutate(getSeancePayload(day, time, selectedPatientId, type, duration));
          created.push(day);
        } catch (error) {
          console.error(error);
          const missing = dates.length - created.length;
          toast.error(`${created.length}/${dates.length} séance(s) créée(s). Échec le ${day} : ${errorMessage(error)}. ${missing} non créée(s).${skippedNote()}`);
          return;
        }
      }

      toast.success(dates.length > 1
        ? `${dates.length} séances ajoutées à partir du ${formatDateToFrLocale(date)} à ${time}`
        : `Séance ajoutée le ${formatDateToFrLocale(date)} à ${time}`);
      if (skipped.length > 0) {
        toast.info(skippedNote().trim(), { duration: 10000 });
      }
      onClose();
      onCreated?.({ date, time, duration });
    } catch (error) {
      console.error(error);
      toast.error(`Les séances n'ont pas pu être ajoutées : ${errorMessage(error)}`);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open: boolean) => (open ? onOpen(): onClose())}>
      {children && (
        <DialogTrigger asChild>
          {children}
        </DialogTrigger>
      )}
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{header}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          {/* Patient Combobox */}
          {!patientId && (
            <div className="space-y-2">
              <Label htmlFor="patient" className="text-xs font-normal">Patient</Label>
              <Popover modal open={patientPickerOpen} onOpenChange={setPatientPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="patient"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={patientPickerOpen}
                    aria-invalid={!!errors.patient}
                    className={cn(
                      "w-full justify-between font-normal aria-[invalid=true]:border-destructive",
                      !selectedPatient && "text-muted-foreground"
                    )}
                  >
                    <span className="truncate">
                      {selectedPatient
                        ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
                        : "Sélectionner un patient…"}
                    </span>
                    <ChevronsUpDown className="opacity-50" aria-hidden="true" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start" aria-label="Rechercher un patient">
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Rechercher un patient…"
                      value={patientSearch}
                      onValueChange={setPatientSearch}
                    />
                    <CommandList>
                      <CommandEmpty>
                        {patients === undefined ? "Chargement…" : "Aucun patient trouvé."}
                      </CommandEmpty>
                      <CommandGroup>
                        {matchingPatients.map((patient) => (
                          <CommandItem
                            key={patient._id}
                            value={patient._id}
                            onSelect={() => {
                              setSelectedPatientId(patient._id);
                              clearError("patient");
                              setPatientPickerOpen(false);
                              setPatientSearch("");
                            }}
                          >
                            <span className="truncate">{patient.firstName} {patient.lastName}</span>
                            <Check
                              aria-hidden="true"
                              className={cn("ml-auto", patient._id === selectedPatientId ? "opacity-100" : "opacity-0")}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              <FieldError message={errors.patient} />
            </div>
          )}

          {/* Seance Type Select */}
          <div className="space-y-2">
            <Label htmlFor="seance-type" className="text-xs font-normal">Type de séance</Label>
            <Select onValueChange={handleTypeChange} value={seanceInfo.type}>
              <SelectTrigger id="seance-type" aria-invalid={!!errors.type}>
                <SelectValue placeholder="Sélectionner un type…"/>
              </SelectTrigger>
              <SelectContent>
                {[...bookableTypes.keys()].map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
                {tariffs !== undefined && bookableTypes.size === 0 && (
                  <p className="px-2 py-1.5 text-sm text-muted-foreground">
                    Aucun type de séance actif : ajoutez-en un dans Paramètres, section Tarifs.
                  </p>
                )}
                {tariffs === undefined && (
                  <p className="px-2 py-1.5 text-sm text-muted-foreground">Chargement…</p>
                )}
              </SelectContent>
            </Select>
            <FieldError message={errors.type} />
          </div>

          {/* Seance Duration Select */}
          <div className="space-y-2">
            <Label htmlFor="seance-duration" className="text-xs font-normal">Durée de la séance</Label>
            <Select
              onValueChange={handleDurationChange}
              value={seanceInfo.duration?.toString() ?? ""}
              disabled={!selectedType || selectedType.durations.length <= 1}
            >
              <SelectTrigger id="seance-duration" aria-invalid={!!errors.duration}>
                <SelectValue placeholder="Sélectionner une durée" />
              </SelectTrigger>
              <SelectContent>
                {selectedType?.durations.map((minutes) => (
                  <SelectItem key={minutes} value={String(minutes)}>{formatSeanceDuration(minutes)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors.duration} />
          </div>

          {/* Seance Date & Time Select */}
          <SeanceSlotFields
            date={date}
            time={time}
            onDateChange={(value) => {
              setDate(value);
              clearError("date");
            }}
            onTimeChange={(value) => {
              setTime(value);
              clearError("time");
            }}
            dateError={errors.date}
            timeError={errors.time}
          />

          {/* Seance Recurrence Select */}
          <div className="flex flex-col w-full gap-4 py-2">
            <div className="flex gap-2">
              <Checkbox
                id="recurring"
                checked={isRecurring}
                onCheckedChange={(checked: boolean) => {
                  setIsRecurring(!!checked);
                  setSeanceInfo("isRecurring", !!checked);
                  clearError("recurrenceFrequency");
                }}
              />
              <Label htmlFor="recurring">Récurrence ?</Label>
            </div>
            {isRecurring && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="recurrence-frequency" className="text-xs font-normal">Fréquence</Label>
                  <Select onValueChange={handleRecurrenceFrequencyChange} value={seanceInfo.recurrenceFrequency ?? ""}>
                    <SelectTrigger id="recurrence-frequency" aria-invalid={!!errors.recurrenceFrequency}>
                      <SelectValue placeholder="Sélectionner la fréquence…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="weekly">Hebdomadaire</SelectItem>
                      <SelectItem value="biweekly">Toutes les 2 semaines</SelectItem>
                    </SelectContent>
                  </Select>
                  <FieldError message={errors.recurrenceFrequency} />
                </div>
                <div className="flex items-center gap-2">
                  <Label htmlFor="recurrence-count">Nombre de séances :</Label>
                  <Input
                    id="recurrence-count"
                    type="number"
                    min={2}
                    max={56}
                    value={recurrenceCount}
                    onChange={(e) => setRecurrenceCount(Number(e.target.value))}
                    className="w-20"
                  />
                </div>
              </div>
            )}
          </div>
          {date && time && <TimeSlotStatus timeSlot={timeSlot} />}

          <DialogFooter>
            <DialogClose asChild>
                <Button variant={"link"}>Annuler</Button>
            </DialogClose>
            <Button disabled={addSeance.pending || timeSlot.status === "conflict"} type="submit">
                Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default SeanceModal;