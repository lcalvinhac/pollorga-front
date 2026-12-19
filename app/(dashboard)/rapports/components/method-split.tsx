import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/convex/lib/paymentMethod";
import { Progress } from "@/components/ui/progress";
import { formatEuros, formatPercent } from "@/lib/billing";

interface MethodTotal {
  method: PaymentMethod;
  amount: number;
  count: number;
}

/**
 * Répartition des règlements de l'année par moyen de paiement (étape F3.3) : une seule série,
 * donc une seule couleur, une barre fine par moyen, montant et part écrits à côté.
 */
export function MethodSplit({ methods }: { methods: readonly MethodTotal[] }) {
  const total = methods.reduce((sum, entry) => sum + entry.amount, 0);
  if (total === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Aucun règlement enregistré cette année.</p>;
  }
  const sorted = [...methods].sort((a, b) => b.amount - a.amount);
  return (
    <ul className="flex flex-col gap-4">
      {sorted.map(({ method, amount, count }) => {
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
  );
}
