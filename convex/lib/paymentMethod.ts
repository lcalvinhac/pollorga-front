import { v, type Infer } from "convex/values";

/**
 * Moyen de paiement d'un règlement (étape F3.1 de docs/feature-proposals.md).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 * Il n'importe que `convex/values`, il peut donc être importé côté client.
 */
export const PAYMENT_METHODS = ["cheque", "virement", "especes", "cb"] as const;

export const paymentMethodValidator = v.union(
    v.literal("cheque"),
    v.literal("virement"),
    v.literal("especes"),
    v.literal("cb"),
);

export type PaymentMethod = Infer<typeof paymentMethodValidator>;

/** Libellés affichés dans l'interface. */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
    cheque: "Chèque",
    virement: "Virement",
    especes: "Espèces",
    cb: "Carte bancaire",
};

export function isPaymentMethod(value: unknown): value is PaymentMethod {
    return typeof value === "string" && (PAYMENT_METHODS as readonly string[]).includes(value);
}

// Échoue à la compilation si la liste et le validateur divergent.
type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
type AssertTrue<T extends true> = T;
export type PaymentMethodsListMatches = AssertTrue<Equals<PaymentMethod, (typeof PAYMENT_METHODS)[number]>>;
