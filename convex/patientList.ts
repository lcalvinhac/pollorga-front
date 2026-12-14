import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { isValidDate, isValidTime } from "@/lib/time";
import { filterPatientsBySearch } from "./lib/search";
import { doc } from "convex-helpers/validators";
import schema from "./schema";
import { getSeanceNoteSummary, seanceNoteSummaryValidator } from "./lib/seanceNote";

/**
 * Liste des patients, triée par nom puis prénom, avec, pour chaque ligne, la dernière séance déjà commencée (et sa note)
 * et un résumé de facturation. Remplace les 3 queries ouvertes par ligne (P3).
 *
 * `today` (YYYY-MM-DD) et `now` (HH:MM) sont la date et l'heure locales du client : le serveur
 * est en UTC et `Date.now()` dans une query ne se met pas à jour avec le temps. Une séance
 * compte si `date < today`, ou si `date === today && time <= now` (U43).
 *
 * `now` est optionnel pour que le serveur puisse être déployé avant le frontend : un client
 * qui ne l'envoie pas encore garde l'ancien comportement (toute séance du jour compte).
 */
export const list = query({
  args: { search: v.string(), today: v.string(), now: v.optional(v.string()) },
  returns: v.array(
    v.object({
      ...doc(schema, "patients").fields,
      lastSeance: v.union(
        v.object({
          _id: v.id("seances"),
          date: v.string(),
          note: seanceNoteSummaryValidator,
        }),
        v.null(),
      ),
      billing: v.object({
        count: v.number(),
        billedCount: v.number(),
        payedCount: v.number(),
        billedOrPayedCount: v.number(),
        oldestUnpaidBilledDate: v.union(v.string(), v.null()),
      }),
    }),
  ),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    if (!isValidDate(args.today)) {
      throw new ConvexError("Date invalide");
    }
    if (args.now !== undefined && !isValidTime(args.now)) {
      throw new ConvexError("Heure invalide");
    }
    // Sans `now`, "23:59" : toute heure valide lui est inférieure ou égale, donc toute séance du jour compte.
    const now = args.now ?? "23:59";

    const patients = await ctx.db
      .query("patients")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const filtered = filterPatientsBySearch(patients, args.search, { includeEmail: true }).sort(
      (a, b) =>
        a.lastName.localeCompare(b.lastName, "fr", { sensitivity: "base" }) ||
        a.firstName.localeCompare(b.firstName, "fr", { sensitivity: "base" }),
    );

    return await Promise.all(
      filtered.map(async (patient) => {
        const seances = await ctx.db
          .query("seances")
          .withIndex("by_user_patient_date", (q) =>
            q.eq("userId", userId).eq("patientId", patient._id),
          )
          .order("desc")
          .collect();

        // Ordre décroissant par date seulement : à date égale, garder l'heure la plus tardive.
        let last: (typeof seances)[number] | null = null;
        for (const seance of seances) {
          if (last && seance.date < last.date) break;
          const started =
            seance.date < args.today || (seance.date === args.today && seance.time <= now);
          if (started && (!last || seance.time > last.time)) last = seance;
        }
        let lastSeance = null;
        if (last) {
          lastSeance = {
            _id: last._id,
            date: last.date,
            note: await getSeanceNoteSummary(ctx.db, userId, last._id),
          };
        }

        let billedCount = 0;
        let payedCount = 0;
        let billedOrPayedCount = 0;
        let oldestUnpaidBilledDate: string | null = null;
        for (const seance of seances) {
          if (seance.isBilled) billedCount++;
          if (seance.isPayed) payedCount++;
          if (seance.isBilled || seance.isPayed) billedOrPayedCount++;
          if (
            seance.isBilled &&
            !seance.isPayed &&
            (oldestUnpaidBilledDate === null || seance.date < oldestUnpaidBilledDate)
          ) {
            oldestUnpaidBilledDate = seance.date;
          }
        }

        return {
          ...patient,
          lastSeance,
          billing: {
            count: seances.length,
            billedCount,
            payedCount,
            billedOrPayedCount,
            oldestUnpaidBilledDate,
          },
        };
      }),
    );
  },
});
