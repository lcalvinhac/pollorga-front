import { v, type Infer } from "convex/values";

/**
 * Fuseau horaire du cabinet (`practitioners.timeZone`) : les séances sont saisies en heure
 * locale du cabinet ("YYYY-MM-DD", "HH:mm"), alors que les fonctions Convex tournent en UTC.
 * Sert au cron des rappels de séance (convex/lib/seanceReminder.ts). Absent : DEFAULT_TIME_ZONE.
 *
 * Liste fermée des fuseaux de France (métropole et outre-mer), décalages calculés par règle :
 * aucune dépendance à `Intl` ni au fuseau du runtime.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Il n'importe que `convex/values`, il peut donc être importé côté client.
 */
export const TIME_ZONES = [
    "Europe/Paris",
    "America/Guadeloupe",
    "America/Martinique",
    "America/Cayenne",
    "Indian/Reunion",
    "Indian/Mayotte",
    "America/Miquelon",
    "Pacific/Tahiti",
    "Pacific/Noumea",
    "Pacific/Wallis",
] as const;

export const timeZoneValidator = v.union(
    v.literal("Europe/Paris"),
    v.literal("America/Guadeloupe"),
    v.literal("America/Martinique"),
    v.literal("America/Cayenne"),
    v.literal("Indian/Reunion"),
    v.literal("Indian/Mayotte"),
    v.literal("America/Miquelon"),
    v.literal("Pacific/Tahiti"),
    v.literal("Pacific/Noumea"),
    v.literal("Pacific/Wallis"),
);

export type TimeZone = Infer<typeof timeZoneValidator>;

/** Fuseau des comptes qui n'en ont pas choisi (comportement d'origine). */
export const DEFAULT_TIME_ZONE: TimeZone = "Europe/Paris";

export const TIME_ZONE_LABELS: Record<TimeZone, string> = {
    "Europe/Paris": "France métropolitaine (UTC+1, été UTC+2)",
    "America/Guadeloupe": "Guadeloupe, Saint-Martin, Saint-Barthélemy (UTC-4)",
    "America/Martinique": "Martinique (UTC-4)",
    "America/Cayenne": "Guyane (UTC-3)",
    "Indian/Reunion": "La Réunion (UTC+4)",
    "Indian/Mayotte": "Mayotte (UTC+3)",
    "America/Miquelon": "Saint-Pierre-et-Miquelon (UTC-3, été UTC-2)",
    "Pacific/Tahiti": "Polynésie française, Tahiti (UTC-10)",
    "Pacific/Noumea": "Nouvelle-Calédonie (UTC+11)",
    "Pacific/Wallis": "Wallis-et-Futuna (UTC+12)",
};

export function isTimeZone(value: unknown): value is TimeZone {
    return typeof value === "string" && (TIME_ZONES as readonly string[]).includes(value);
}

const HOUR_MS = 60 * 60 * 1000;

/** `n`-ième dimanche (1 = premier, -1 = dernier) du mois `month` (0-11), à `hourUtc` UTC. */
function sundayAtUtc(year: number, month: number, n: number, hourUtc: number): number {
    if (n < 0) {
        const lastDay = new Date(Date.UTC(year, month + 1, 0));
        return Date.UTC(year, month, lastDay.getUTCDate() - lastDay.getUTCDay(), hourUtc);
    }
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const firstSunday = 1 + ((7 - firstWeekday) % 7);
    return Date.UTC(year, month, firstSunday + 7 * (n - 1), hourUtc);
}

/** Décalage (ms) de l'heure locale de `timeZone` par rapport à UTC, à l'instant `ms`. */
export function timeZoneOffsetMs(timeZone: TimeZone, ms: number): number {
    const year = new Date(ms).getUTCFullYear();
    switch (timeZone) {
        case "Europe/Paris": {
            // Heure d'été : du dernier dimanche de mars au dernier dimanche d'octobre, à 01:00 UTC.
            const summer = ms >= sundayAtUtc(year, 2, -1, 1) && ms < sundayAtUtc(year, 9, -1, 1);
            return (summer ? 2 : 1) * HOUR_MS;
        }
        case "America/Miquelon": {
            // Règle nord-américaine : du 2e dimanche de mars 02:00 locale (05:00 UTC) au
            // 1er dimanche de novembre 02:00 locale d'été (04:00 UTC).
            const summer = ms >= sundayAtUtc(year, 2, 2, 5) && ms < sundayAtUtc(year, 10, 1, 4);
            return (summer ? -2 : -3) * HOUR_MS;
        }
        case "America/Guadeloupe":
        case "America/Martinique":
            return -4 * HOUR_MS;
        case "America/Cayenne":
            return -3 * HOUR_MS;
        case "Indian/Reunion":
            return 4 * HOUR_MS;
        case "Indian/Mayotte":
            return 3 * HOUR_MS;
        case "Pacific/Tahiti":
            return -10 * HOUR_MS;
        case "Pacific/Noumea":
            return 11 * HOUR_MS;
        case "Pacific/Wallis":
            return 12 * HOUR_MS;
    }
}
