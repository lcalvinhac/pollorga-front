import { v } from "convex/values";
import { mutation } from "./_generated/server";

/**
 * @deprecated Non utilisé par l'application et barème « exemple » faux.
 * Les prix réels sont dans lib/pricing.ts. À supprimer (puis relancer `npx convex dev`
 * pour régénérer convex/_generated).
 */
export const generate = mutation({
  args: {
    seances: v.array(v.object({
      id: v.id("seances"),
      type: v.string(),
      date: v.string(),
      time: v.string(),
    })),
  },
  handler: async (ctx, { seances }) => {
    const totalAmount = seances.reduce((sum, seance) => {
      // Add logic for calculating the amount for each seance (e.g., based on type)
      const amount = seance.type === "Bilan" ? 100 : 50; // Example
      return sum + amount;
    }, 0);

    return {
      items: seances.map((seance) => ({
        name: seance.type,
        date: seance.date,
        amount: seance.type === "Bilan" ? 100 : 50, // Example pricing logic
      })),
      total: totalAmount,
    };
  },
});
