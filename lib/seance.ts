/**
 * Helpers purs sur les séances, partagés par le frontend et convex/.
 * Aucun import d'exécution : ce module peut entrer dans le bundle Convex.
 */

/**
 * Durée proposée à la réservation d'un type à prix forfaitaire (sans durée dans ses tarifs,
 * comme Bilan et Bilan d'évolution), en minutes (2h30). Les types tarifés par durée proposent
 * leurs durées (étape F2.4 : seance-create-modal.tsx les lit dans les tarifs).
 */
export const BILAN_DURATION = 150;

/** Durée en minutes pour l'affichage : "45 min", "1h", "2h30". */
export function formatSeanceDuration(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`;
}

/** Tri chronologique : date puis heure ("YYYY-MM-DD", "HH:MM"). */
export function compareSeanceDateTime(
    a: { date: string; time: string },
    b: { date: string; time: string },
): number {
    return a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
}
