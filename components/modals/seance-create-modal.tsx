import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/convex/_generated/api";
import { useSeanceModal, type RecurrenceFrequency } from "@/store/use-seance-modal";
import React, { useEffect, useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import TimePicker from "../time-picker";
import { Checkbox } from "../ui/checkbox";
import { addWeeks } from 'date-fns';
import { useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import DateSelect from "../date-select";
import { formatDate } from "@/lib/utils";
import type { Id } from "@/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";

type TimeSlotConflict = Extract<
  FunctionReturnType<typeof api.seance.check_time_slot>,
  { result: true }
>;

type TimeSlotState =
  | { status: "free" }
  | { status: "checking" }
  | { status: "conflict"; conflict: TimeSlotConflict }
  | { status: "error" };

const isRecurrenceFrequency = (value: string): value is RecurrenceFrequency =>
  value === "weekly" || value === "biweekly";

interface SeanceModalProps {
  children: React.ReactNode;
  patientId?: Id<"patients">;
  header: string;
  description?: string;
  defaultDate?: string;  // Changed from Date to string
  defaultTime?: string;
}

const SeanceModal = ({
  children,
  patientId,
  header,
  description,
  defaultDate,
  defaultTime
}: SeanceModalProps) => {

  const { isOpen, onClose, onOpen, seanceInfo, setSeanceInfo} = useSeanceModal();

  const [selectedPatientId, setSelectedPatientId] = useState<Id<"patients"> | "">(patientId ?? "");
  // Source unique pour la date et l'heure : l'état local du modal (le store ne les porte plus).
  const [date, setDate] = useState<string | undefined>(defaultDate);
  const [time, setTime] = useState<string | undefined>(defaultTime);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceCount, setRecurrenceCount] = useState(10);
  const [timeSlot, setTimeSlot] = useState<TimeSlotState>({ status: "free" });

  // À chaque ouverture, repartir du créneau cliqué (le composant peut rester monté entre deux ouvertures).
  useEffect(() => {
    if (isOpen) {
      setDate(defaultDate);
      setTime(defaultTime);
    }
  }, [isOpen, defaultDate, defaultTime]);

  // `mutate` est stable (voir useApiMutation), il peut figurer dans les dépendances.
  const { mutate: checkTimeSlot } = useApiMutation(api.seance.check_time_slot);

  // Vérifie le créneau choisi par l'utilisateur (date, heure, durée) à chaque changement.
  useEffect(() => {
    const duration = seanceInfo.duration;
    if (!isOpen || !date || !time || !duration) {
      setTimeSlot({ status: "free" });
      return;
    }

    // Pas de résultat affiché tant que la vérification du nouveau créneau n'est pas revenue.
    setTimeSlot({ status: "checking" });
    // Ignore la réponse d'une vérification devenue obsolète.
    let stale = false;
    checkTimeSlot({ date, time, duration })
      .then((check) => {
        if (!stale) setTimeSlot(check.result ? { status: "conflict", conflict: check } : { status: "free" });
      })
      .catch((error: unknown) => {
        console.error("Error checking time slot:", error instanceof ConvexError ? error.data : error);
        // Échec de la vérification (réseau, auth...) : ne pas l'afficher comme un conflit.
        // La soumission revérifie toutes les dates, donc le bouton reste actif.
        if (!stale) setTimeSlot({ status: "error" });
      });

    return () => {
      stale = true;
    };
  }, [isOpen, date, time, seanceInfo.duration, checkTimeSlot]);


  const addSeance = useApiMutation(api.seance.create)
  const patients = useQuery(api.patients.get_all)



  const handleDateChange = (date: Date | null) => {
    setDate(date ? formatDate(date) : undefined);
  }

  const handleTypeChange = (type: string) => {
    setSeanceInfo("type", type ? type : "");

    if (type === "Bilan" || type === "Bilan d'évolution") {
      setSeanceInfo("duration", "150");
    } else {
      setSeanceInfo("duration", "");
    }
  };

  const handleDurationChange = (duration: string) => {
    setSeanceInfo("duration", duration);
  };

  const handleTimeChange = (time: string) => {
    setTime(time || undefined);
  };

  const generateRecurringDates = (startDateStr: string, frequency: RecurrenceFrequency, count: number) => {
    const dates = [];
    const [year = 0, month = 1, day = 1] = startDateStr.split('-').map(Number);
    let currentDate = new Date(year, month - 1, day);  // month - 1 because JS months are 0-based

    for (let i = 0; i < count; i++) {
      dates.push(formatDate(currentDate));
      currentDate = addWeeks(currentDate, frequency === 'weekly' ? 1 : 2);
    }

    return dates;
  };

  const handleRecurrenceFrequencyChange = (frequency: string) => {
    if (isRecurrenceFrequency(frequency)) {
      setSeanceInfo("recurrenceFrequency", frequency);
    }
  };

  const getSeancePayload = (date: string, time: string, patientId: Id<"patients">) => {
    return {
      patientId,
      date,
      time,
      duration: seanceInfo.duration,
      type: seanceInfo.type
    };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedPatientId || !seanceInfo.duration) return;
    if (!date) {
      toast.warning("Veuillez choisir une date");
      return;
    }
    if (!time) {
      toast.warning("Veuillez choisir une heure");
      return;
    }

    const errorMessage = (error: unknown) =>
      error instanceof ConvexError ? String(error.data) : "erreur inattendue";

    try {
      const dates = isRecurring && seanceInfo.recurrenceFrequency
        ? generateRecurringDates(date, seanceInfo.recurrenceFrequency, recurrenceCount)
        : [date];

      // 1. Vérifier TOUTES les dates avant de créer quoi que ce soit : un conflit annule l'ensemble.
      const conflicts: string[] = [];
      for (const day of dates) {
        const check = await checkTimeSlot({ date: day, time, duration: seanceInfo.duration });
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
          await addSeance.mutate(getSeancePayload(day, time, selectedPatientId));
          created.push(day);
        } catch (error) {
          console.error(error);
          const missing = dates.length - created.length;
          toast.error(`${created.length}/${dates.length} séance(s) créée(s). Échec le ${day} : ${errorMessage(error)}. ${missing} non créée(s).`);
          return;
        }
      }

      toast.success(dates.length > 1 ? `${dates.length} séances ajoutées!` : "Séance ajoutée!");
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(`Erreur lors de la création des séances : ${errorMessage(error)}`);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open: boolean) => (open ? onOpen(): onClose())}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{header}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          {/* Patient Select */}
          {!patientId && (
            <div className="space-y-2">
              <Label htmlFor="patient" className="text-xs font-normal">Patient</Label>
              <Select onValueChange={(value) => setSelectedPatientId(patients?.find((p) => p._id === value)?._id ?? "")} value={selectedPatientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un patient..." />
                </SelectTrigger>
                <SelectContent>
                  {patients?.map((patient) => (
                    <SelectItem key={patient._id} value={patient._id}>
                      {patient.firstName} {patient.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Seance Type Select */}
          <div className="space-y-2">
            <Label htmlFor="type" className="text-xs font-normal">Type de séance</Label>
            <Select onValueChange={handleTypeChange} value={seanceInfo.type}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un type..."/>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Suivi">Séance de suivi</SelectItem>
                <SelectItem value="Bilan">Bilan</SelectItem>
                <SelectItem value="Bilan d'évolution">Bilan d&apos;évolution</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Seance Duration Select */}
          <div className="space-y-2">
            <Label htmlFor="type" className="text-xs font-normal">Durée de la séance</Label>
            <Select
              onValueChange={handleDurationChange}
              value={seanceInfo.duration}
              disabled={!seanceInfo.type || seanceInfo.type === "Bilan" || seanceInfo.type === "Bilan d'évolution"}
            >
              <SelectTrigger>
                <SelectValue>
                  {seanceInfo.type === "Bilan" || seanceInfo.type === "Bilan d'évolution"
                      ? "2h30"
                      : seanceInfo.duration || "Sélectionner une durée"
                    }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {seanceInfo.type === "Suivi" ? (
                  <>
                    <SelectItem value="30">30min</SelectItem>
                    <SelectItem value="45">45min</SelectItem>
                  </>
                ) : (
                  <SelectItem value="150">2h30</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Seance Date & Time Select */}
          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-2">
              <Label htmlFor="date" className="text-xs font-normal">Date</Label>
              <DateSelect
                value={date}
                onChange={handleDateChange}
                disabled={false}
                />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time" className="text-xs font-normal">Heure</Label>
              <TimePicker value={time} onChange={handleTimeChange} />
            </div>

          </div>

          {/* Seance Recurrence Select */}
          <div className="flex flex-col w-full gap-4 min-h-36 py-2">
            <div className="flex gap-2">
              <Checkbox
                checked={isRecurring}
                onCheckedChange={(checked: boolean) => {
                  setIsRecurring(!!checked);
                  setSeanceInfo("isRecurring", !!checked);
                }}
              />
              <Label>Récurrence ?</Label>
            </div>
            {isRecurring && (
              <div className="space-y-4">
                <Select onValueChange={handleRecurrenceFrequencyChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner la fréquence..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Hebdomadaire</SelectItem>
                    <SelectItem value="biweekly">Bihebdomadaire</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center gap-2">
                  <Label>Nombre de séances:</Label>
                  <Input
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
          {date && time && (
            <div className="text-center text-sm text-destructive">
              {timeSlot.status === "conflict" && (
                <div>
                  Le créneau sélectionné n&apos;est pas disponible
                  <br />
                  <span className="text-xs font-bold">
                    [{timeSlot.conflict.startTime}-{timeSlot.conflict.endTime}] - {timeSlot.conflict.patientName}
                  </span>
                </div>
              )}
              {timeSlot.status === "checking" && (
                <div className="text-muted-foreground">Vérification...</div>
              )}
              {timeSlot.status === "error" && (
                <div>Impossible de vérifier la disponibilité du créneau, réessayez.</div>
              )}
            </div>
          )}

          <DialogFooter>
            <DialogClose asChild>
                <Button variant={"link"}>Annuler</Button>
            </DialogClose>
            <Button disabled={addSeance.pending || timeSlot.status === "conflict"} type="submit" className="w-32">
                Enregistrer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default SeanceModal;