"use client"

import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, isSameDay, startOfISOWeek } from "date-fns";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { capitalize, cn, formatDate, isValidDate, minutesToTime, parseLocalDate, timeToMinutes } from "@/lib/utils";
import Day, { type SlotSelectHandler } from "./day";
import type { ProposeSlotHandler } from "./seance-actions";
import type { Id } from "@/convex/_generated/dataModel";
import SeanceModal from "@/components/modals/seance-create-modal";
import { useSeanceModal } from "@/store/use-seance-modal";
import { usePathname, useSearchParams } from "next/navigation";
import useMediaQuery from "@/hooks/use-media-query";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { closureOn, weekdayOf } from "@/convex/lib/unavailability";

export type AgendaSeance = FunctionReturnType<typeof api.agenda.week>[number];

export interface AgendaDay {
    date: Date;
    /** Même date au format YYYY-MM-DD (heure locale), comme `seance.date`. */
    iso: string;
}

// Colonnes partagées par l'en-tête et la grille : gouttière des heures puis
// un jour (téléphone et tablette) ou 7 jours de même largeur.
const GRID_COLUMNS_DAY = "grid grid-cols-[4rem_minmax(0,1fr)]";
const GRID_COLUMNS_WEEK = "grid grid-cols-[4rem_repeat(7,minmax(0,1fr))]";

/** Sous le point de rupture `lg` de Tailwind (1024px), l'agenda n'affiche qu'un jour :
 * à 768px, sept colonnes de 45px ne laissent pas lire les noms. */
const PHONE_QUERY = "(max-width: 1023.98px)";

const WEEKDAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

/** Plage du TimePicker : de 08:00 à 20:00 inclus (la grille, elle, va jusqu'à 21:00). */
const FIRST_SLOT_MINUTES = 8 * 60;
const LAST_SLOT_MINUTES = 20 * 60;

/**
 * Créneau proposé par « Ajouter une séance » quand aujourd'hui est affiché : aujourd'hui, au quart d'heure suivant.
 * Avant 08:00, 08:00 ; après 20:00, pas d'heure (l'utilisateur la choisit).
 */
const nextQuarterHourSlot = (): { date: string; time?: string } => {
    const now = new Date();
    const minutes = Math.ceil((now.getHours() * 60 + now.getMinutes() + 1) / 15) * 15;
    const slot = Math.max(minutes, FIRST_SLOT_MINUTES);
    return {
        date: formatDate(now),
        time: slot <= LAST_SLOT_MINUTES ? minutesToTime(slot) : undefined,
    };
};

/** Première heure de la grille (08:00), en minutes depuis minuit. */
const GRID_START_MINUTES = 8 * 60;

/** Marge laissée au-dessus de l'heure visée quand l'agenda s'ouvre sur aujourd'hui : une heure. */
const SCROLL_LEAD_MINUTES = 60;

/** Marge, en minutes de grille, laissée autour d'une séance amenée à l'écran après sa création. */
const SCROLL_MARGIN_MINUTES = 15;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Jour de `date` (minuit, heure locale), ou aujourd'hui si `date` est absente ou n'est pas un "YYYY-MM-DD" valide. */
const dayOf = (date?: string | null): Date => {
    if (date && isValidDate(date)) return parseLocalDate(date);
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const Agenda = () => {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const dateParam = searchParams.get('date');

    const isPhone = useMediaQuery(PHONE_QUERY);

    // Un seul modal de création pour toute la grille : son ouverture est partagée
    // (store global), un modal par créneau s'ouvrirait en même temps que celui-ci.
    const { onOpen } = useSeanceModal();
    // `patientId` : patient présélectionné quand le créneau est proposé depuis la liste d'attente (F4.3).
    const [slot, setSlot] = useState<{ date?: string; time?: string; patientId?: Id<"patients"> }>({});
    // Créneau qui a ouvert le modal : le focus y revient à la fermeture
    // (par défaut, Radix le rend au déclencheur du Dialog, le bouton « Ajouter une séance »).
    const slotTriggerRef = useRef<HTMLElement | null>(null);

    const openSlot: SlotSelectHandler = (date, time, trigger) => {
        slotTriggerRef.current = trigger;
        setSlot({ date, time });
        onOpen();
    };

    // Étape F4.3 : après une annulation, « Proposer ce créneau » ouvre le modal sur le créneau
    // libéré avec le patient en attente présélectionné (modifiable).
    const proposeSlot: ProposeSlotHandler = ({ patientId, date, time }) => {
        slotTriggerRef.current = null;
        setSlot({ date, time, patientId });
        onOpen();
    };

    const returnFocusToSlot = (event: Event) => {
        const trigger = slotTriggerRef.current;
        slotTriggerRef.current = null;
        if (trigger?.isConnected) {
            event.preventDefault();
            // Sans défilement : après une création, l'agenda vient d'amener la nouvelle séance à l'écran
            // (`scrollSeanceIntoView`), et le créneau était visible quand il a été cliqué.
            trigger.focus({ preventScroll: true });
        }
    };

    // Jour sélectionné, lu dans `?date=YYYY-MM-DD` pour survivre à un rechargement :
    // sa semaine est affichée sur grand écran, lui seul sur téléphone.
    const selectedDay = useMemo(() => dayOf(dateParam), [dateParam]);

    /**
     * Remplace `?date=` dans l'URL (sans entrée d'historique) ; `null` le retire, la vue revient à aujourd'hui.
     * `history.replaceState` met à jour `useSearchParams` sans requête serveur, contrairement à `router.replace`.
     */
    const showDay = (day: Date | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (day) {
            params.set('date', formatDate(day));
        } else {
            params.delete('date');
        }
        const query = params.toString();
        window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    };

    const startOfWeek = useMemo(() => startOfISOWeek(selectedDay), [selectedDay]);
    // 0 = lundi ... 6 = dimanche
    const dayIndex = (selectedDay.getDay() + 6) % 7;

    const weekCalendar = useMemo<AgendaDay[]>(
        () => Array.from({ length: 7 }, (_, index) => {
            const date = addDays(startOfWeek, index);
            return { date, iso: formatDate(date) };
        }),
        [startOfWeek]
    );

    // Une seule query pour toute la semaine affichée (lundi -> dimanche).
    const weekSeances = useQuery(api.agenda.week, {
        from: formatDate(startOfWeek),
        to: formatDate(addDays(startOfWeek, 6)),
    });

    // Étape F4.2 : fermetures de la semaine et horaires d'ouverture, ombrés dans chaque jour.
    const weekClosures = useQuery(api.unavailability.list, {
        from: formatDate(startOfWeek),
        to: formatDate(addDays(startOfWeek, 6)),
    });
    const workingHours = useQuery(api.practitioners.get, {})?.workingHours;

    const shownDays = isPhone ? weekCalendar.slice(dayIndex, dayIndex + 1) : weekCalendar;
    const gridColumns = isPhone ? GRID_COLUMNS_DAY : GRID_COLUMNS_WEEK;
    const step = isPhone ? 1 : 7;

    const next = () => {
        showDay(addDays(selectedDay, step));
    };

    const previous = () => {
        showDay(addDays(selectedDay, -step));
    };

    const goToToday = () => {
        showDay(null);
    };

    const formatWeekHeader = () => {
        if (isPhone) {
            return selectedDay.toLocaleString("fr", { month: "long", year: "numeric" });
        }
        const endOfWeek = addDays(startOfWeek, 6);
        if (startOfWeek.getMonth() === endOfWeek.getMonth()) {
            return startOfWeek.toLocaleString("fr", { month: "long", year: "numeric"});
        }
        if (startOfWeek.getFullYear() !== endOfWeek.getFullYear()) {
            return `${startOfWeek.toLocaleString("fr", { month: "long", year: "numeric" })} - ${capitalize(endOfWeek.toLocaleString("fr", { month: "long", year: "numeric" }))}`;
        }
        return `${startOfWeek.toLocaleString("fr", { month: "long" })} - ${endOfWeek.toLocaleString("fr", { month: "long", year: "numeric"})}`;
    };

    const today = new Date();

    // Conteneur qui défile et grille des heures : la grille (sous l'en-tête collant)
    // sert à convertir une heure en position, à raison d'1rem par quart d'heure comme dans `seance.tsx`.
    const scrollRef = useRef<HTMLDivElement>(null);
    const gridRef = useRef<HTMLDivElement>(null);

    /**
     * Position (en px, dans le conteneur qui défile) de `minutes` depuis minuit, mesurée sur la grille.
     * `null` tant que la grille n'est pas rendue.
     */
    const offsetOfMinutes = (minutes: number): number | null => {
        const grid = gridRef.current;
        if (!grid) return null;
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
        // Marge haute (pt-2) de chaque colonne : la ligne 08:00 commence en dessous.
        const paddingTop = grid.firstElementChild
            ? parseFloat(getComputedStyle(grid.firstElementChild).paddingTop) || 0
            : 0;
        return grid.offsetTop + paddingTop + ((minutes - GRID_START_MINUTES) / 15) * rem;
    };

    // Clé de la plage affichée (la semaine, ou le jour sur téléphone) : l'effet ci-dessous
    // ne s'exécute qu'à l'ouverture de l'agenda et quand on change de semaine ou de jour.
    const shownRangeKey = shownDays.map((day) => day.iso).join(",");

    // Plage pour laquelle la position d'ouverture a déjà été appliquée : les mises à jour
    // suivantes des séances (création, déplacement) ne font pas défiler l'agenda.
    const openedRangeRef = useRef<string | null>(null);

    // Si la plage affichée contient aujourd'hui, l'ouvrir une heure avant l'heure actuelle,
    // ou plus haut si la première séance du jour commence avant (étape 37.2) : elle est alors
    // visible juste sous l'en-tête, avec une marge. Sinon, à 08:00.
    // Sans animation : c'est la position d'ouverture, pas un déplacement.
    useEffect(() => {
        if (openedRangeRef.current === shownRangeKey) return;
        const container = scrollRef.current;
        const grid = gridRef.current;
        if (!container || !grid) return;
        const now = new Date();
        const todayIso = formatDate(now);
        const showsToday = shownRangeKey.split(",").includes(todayIso);
        if (!showsToday) {
            openedRangeRef.current = shownRangeKey;
            container.scrollTo({ top: 0, behavior: "auto" });
            return;
        }
        // Attendre les séances de la semaine pour connaître la première du jour.
        if (!weekSeances) return;
        let targetMinutes = now.getHours() * 60 + now.getMinutes() - SCROLL_LEAD_MINUTES;
        for (const seance of weekSeances) {
            if (seance.date !== todayIso) continue;
            targetMinutes = Math.min(targetMinutes, timeToMinutes(seance.time) - SCROLL_MARGIN_MINUTES);
        }
        const target = offsetOfMinutes(targetMinutes);
        if (target === null) return;
        openedRangeRef.current = shownRangeKey;
        // Cible au-dessus de 08:00 (avant 09:00, ou séance à 08:00) : on reste en haut.
        container.scrollTo({ top: Math.max(0, target - grid.offsetTop), behavior: "auto" });
        // Les mises à jour suivantes de `weekSeances` ne refont pas défiler (voir `openedRangeRef`).
    }, [shownRangeKey, weekSeances]);

    /**
     * Après une création depuis l'agenda : si la (première) séance est dans la plage affichée
     * et hors de l'écran, la faire défiler jusqu'à elle. Animation coupée si l'utilisateur
     * a demandé moins de mouvement (`prefers-reduced-motion`).
     */
    const scrollSeanceIntoView = ({ date, time, duration }: { date: string; time: string; duration: number }) => {
        const container = scrollRef.current;
        const grid = gridRef.current;
        if (!container || !grid || !shownDays.some((day) => day.iso === date)) return;
        const start = timeToMinutes(time);
        const top = offsetOfMinutes(start - SCROLL_MARGIN_MINUTES);
        const bottom = offsetOfMinutes(start + duration + SCROLL_MARGIN_MINUTES);
        if (top === null || bottom === null) return;
        // Zone visible sous l'en-tête collant, dont la hauteur est la position de la grille.
        const visibleTop = container.scrollTop + grid.offsetTop;
        const visibleBottom = container.scrollTop + container.clientHeight;
        let scrollTop: number;
        if (top < visibleTop) {
            scrollTop = top - grid.offsetTop;
        } else if (bottom > visibleBottom) {
            // Assez bas pour montrer la fin, sans cacher le début si la séance est plus haute que l'écran.
            scrollTop = Math.min(bottom - container.clientHeight, top - grid.offsetTop);
        } else {
            return;
        }
        const reduceMotion = window.matchMedia(REDUCED_MOTION_QUERY).matches;
        container.scrollTo({ top: Math.max(0, scrollTop), behavior: reduceMotion ? "auto" : "smooth" });
    };

    // Flèches rendues à deux endroits : à côté du titre au téléphone, en bout d'en-tête
    // à partir de lg, où le titre change de largeur d'une semaine à l'autre et les
    // déplacerait sous le curseur. Une seule des deux est affichée (l'autre est en display: none).
    const navArrows = (className: string) => (
        <div className={cn("flex shrink-0 items-center rounded-md border border-input bg-card", className)}>
            <Button variant="ghost" size="icon" onClick={previous} aria-label={isPhone ? "Jour précédent" : "Semaine précédente"} className="rounded-r-none">
                <ChevronLeft />
            </Button>
            <span className="h-6 w-px bg-border" />
            <Button variant="ghost" size="icon" onClick={next} aria-label={isPhone ? "Jour suivant" : "Semaine suivante"} className="rounded-l-none">
                <ChevronRight />
            </Button>
        </div>
    );

    return (
        <div className="flex h-full min-h-0 flex-col gap-6 print:h-auto">
            <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <div className="flex min-w-0 items-center gap-3">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {capitalize(formatWeekHeader())}
                    </h1>
                    {navArrows("lg:hidden print:hidden")}
                </div>
                <div className="flex items-center gap-2 print:hidden">
                    <SeanceModal
                        header="Ajouter une séance"
                        description="Choisissez d'ajouter une séance de suivi ou un bilan pour le patient"
                        defaultDate={slot.date}
                        defaultTime={slot.time}
                        defaultPatientId={slot.patientId}
                        onCloseAutoFocus={returnFocusToSlot}
                        onCreated={scrollSeanceIntoView}
                    >
                        <Button
                            aria-label="Ajouter une séance"
                            onClick={() => {
                                slotTriggerRef.current = null;
                                // Sur une autre semaine (ou un autre jour au téléphone), propose
                                // le premier jour affiché, sans heure : l'utilisateur la choisit.
                                const proposed = nextQuarterHourSlot();
                                setSlot(shownDays.some((day) => day.iso === proposed.date)
                                    ? proposed
                                    : { date: shownDays[0]?.iso });
                            }}
                        >
                            <CalendarPlus />
                            <span className="hidden sm:inline">Ajouter une séance</span>
                        </Button>
                    </SeanceModal>
                    <Button variant="outline" onClick={goToToday}>
                        Aujourd&apos;hui
                    </Button>
                    {navArrows("hidden lg:flex")}
                </div>
            </header>
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-card shadow-card print:overflow-visible">
                <div ref={scrollRef} className="relative flex flex-1 flex-col overflow-y-auto print:h-auto print:overflow-visible">
                    <div className={cn(gridColumns, "sticky top-0 z-10 border-b bg-card")}>
                        <div></div>
                        {shownDays.map((day) => {
                            const isToday = isSameDay(day.date, today);
                            return (
                                <div className="flex items-baseline gap-2 border-l px-3 py-3" key={day.iso}>
                                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                        {WEEKDAYS[(day.date.getDay() + 6) % 7]}
                                    </span>
                                    <span className={isToday
                                        ? "inline-flex size-7 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground tabular"
                                        : "text-sm font-semibold tabular"}>
                                        {day.date.getDate()}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    {/* Marge haute sur chaque colonne (et non sur le conteneur qui défile) :
                        le libellé 08:00 reste visible, l'en-tête collant reste en haut
                        et les bordures des jours vont jusqu'à l'en-tête.
                        flex-1 : si l'écran est plus haut que la grille, les colonnes descendent jusqu'en bas. */}
                    <div ref={gridRef} className={cn(gridColumns, "flex-1 *:pt-2")}>
                        <div className="flex flex-col pr-3 text-right">
                            {Array.from({ length: 13 }, (_, i) => i + 8).map((hour) => (
                                <div key={hour} className="h-16 relative">
                                    <span className="absolute -top-2 right-0 font-mono text-[11px] text-muted-foreground">
                                        {String(hour).padStart(2, "0")}:00
                                    </span>
                                </div>
                            ))}
                        </div>
                        {shownDays.map((day) => (
                            <Day
                                key={day.iso}
                                day={day}
                                seances={weekSeances?.filter((seance) => seance.date === day.iso)}
                                onSlotSelect={openSlot}
                                onProposeSlot={proposeSlot}
                                isPhone={isPhone}
                                closure={weekClosures ? closureOn(weekClosures, day.iso) : undefined}
                                openingHours={workingHours
                                    ? workingHours.find((hours) => hours.weekday === weekdayOf(day.iso)) ?? null
                                    : undefined}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Agenda;