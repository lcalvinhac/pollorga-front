import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { requireUserId } from "./lib/auth";
import { isValidDate } from "@/lib/time";
import { filterPatientsBySearch } from "./lib/search";
import { doc } from "convex-helpers/validators";
import schema from "./schema";
import { getSeanceNoteSummary, seanceNoteSummaryValidator } from "./lib/seanceNote";

/**
 * Liste des patients, triée par nom puis prénom, avec, pour chaque ligne, la dernière séance jusqu'à aujourd'hui inclus (et sa note)
 * et un résumé de facturation. Remplace les 3 queries ouvertes par ligne (P3).
 *
 * `today` est la date locale du client (YYYY-MM-DD) : le serveur est en UTC et
 * `Date.now()` dans une query ne se met pas à jour avec le temps.
 */
export const list = query({
  args: { search: v.string(), today: v.string() },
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

        // Ordre décroissant par date : la première séance <= today est la dernière en date.
        const last = seances.find((seance) => seance.date <= args.today) ?? null;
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
