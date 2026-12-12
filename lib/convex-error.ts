import { ConvexError } from "convex/values";

/**
 * Message à afficher pour une erreur de mutation ou de query. Les ConvexError levées par
 * convex/ portent un message destiné à l'utilisateur (en français) ; toute autre erreur
 * affiche `fallback`, pour ne jamais montrer un message technique ou des données patient.
 */
export function convexErrorMessage(error: unknown, fallback: string): string {
    return error instanceof ConvexError && typeof error.data === "string" ? error.data : fallback;
}
