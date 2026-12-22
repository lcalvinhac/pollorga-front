import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/convex/lib/paymentMethod";
import { Progress } from "@/components/ui/progress";
import { formatEuros, formatPercent } from "@/lib/billing";

interface MethodTotal {
  method: PaymentMethod;
  amount: number;
  count: number;
}

/** Nom d'un moyen dans la phrase des moyens non utilisés (« Aucun virement, espèces ni carte »). */
const UNUSED_METHOD_WORDS: Record<PaymentMethod, string> = {
  cheque: "chèque",
  virement: "virement",
  especes: "espèces",
  cb: "carte",
};

/** Phrase quand un seul moyen n'est pas utilisé : l'accord de « aucun » dépend du mot. */
const SINGLE_UNUSED_METHOD_SENTENCES: Record<PaymentMethod, string> = {
  cheque: "Aucun chèque",
  virement: "Aucun virement",
  especes: "Aucun règlement en espèces",
  cb: "Aucune carte",
};

const unusedMethodsSentence = (unused: readonly PaymentMethod[]): string => {
  const words = unused.map((method) => UNUSED_METHOD_WORDS[method]);
  const last = words.pop();
  const [single] = unused;
  if (words.length === 0 && single) return SINGLE_UNUSED_METHOD_SENTENCES[single];
  return `Aucun ${words.join(", ")} ni ${last}`;
};

/**
 * Répartition des règlements de l'année par moyen de paiement (étape F3.3) : une seule série,
 * donc une seule couleur, une barre fine par moyen utilisé, montant et part écrits à côté.
 * Les moyens sans règlement tiennent sur une seule ligne, plutôt qu'en barres à 0 %.
 */
export function MethodSplit({ methods }: { methods: readonly MethodTotal[] }) {
  const total = methods.reduce((sum, entry) => sum + entry.amount, 0);
  if (total === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Aucun règlement enregistré cette année.</p>;
  }
  const used = methods.filter((entry) => entry.count > 0).sort((a, b) => b.amount - a.amount);
  const unused = methods.filter((entry) => entry.count === 0).map((entry) => entry.method);
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {used.map(({ method, amount, count }) => {
          const share = (amount / total) * 100;
          return (
            <li key={method} className="flex flex-col gap-1.5">
              <div className="flex items-baseline gap-2 text-sm">
                <span className="font-medium">{PAYMENT_METHOD_LABELS[method]}</span>
                <span className="text-muted-foreground tabular">
                  {count} {count > 1 ? "règlements" : "règlement"}
                </span>
                <span className="ml-auto font-medium tabular">{formatEuros(amount)}</span>
                <span className="w-14 text-right text-muted-foreground tabular">{formatPercent(share)} %</span>
              </div>
              <Progress
                value={share}
                aria-label={`Part des règlements par ${PAYMENT_METHOD_LABELS[method].toLowerCase()}`}
                className="[&>div]:bg-chart-1"
              />
            </li>
          );
        })}
      </ul>
      {unused.length > 0 && <p className="text-sm text-muted-foreground">{unusedMethodsSentence(unused)}</p>}
    </div>
  );
}
