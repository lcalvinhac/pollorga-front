"use client";

import { useState } from "react";
import { useConvex } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { PAYMENT_METHOD_LABELS } from "@/convex/lib/paymentMethod";
import { Button } from "@/components/ui/button";
import { buildCsv, downloadCsv, formatCsvAmount } from "@/lib/csv";
import { convexErrorMessage } from "@/lib/convex-error";
import { formatDateToFrLocale } from "@/lib/utils";

const PAGE_SIZE = 200;
type PaymentsPage = FunctionReturnType<typeof api.reports.payments_page>;

const HEADER = ["Date", "Patient", "Facture", "Montant (€)", "Moyen de paiement"] as const;

/**
 * « Exporter le livre des recettes (CSV) » (étape F3.3) : une ligne par règlement de l'année,
 * lue page par page (api.reports.payments_page) puis assemblée dans le navigateur.
 */
export function ExportCsvButton({ year }: { year: number }) {
  const convex = useConvex();
  const [pending, setPending] = useState(false);

  const exportCsv = async () => {
    setPending(true);
    try {
      const rows: string[][] = [];
      let cursor: string | null = null;
      for (;;) {
        const result: PaymentsPage = await convex.query(api.reports.payments_page, {
          year,
          paginationOpts: { numItems: PAGE_SIZE, cursor },
        });
        for (const payment of result.page) {
          rows.push([
            formatDateToFrLocale(payment.date),
            payment.patientName ?? "Patient supprimé",
            payment.invoiceNumber ?? "",
            formatCsvAmount(payment.amount),
            PAYMENT_METHOD_LABELS[payment.method],
          ]);
        }
        if (result.isDone) break;
        cursor = result.continueCursor;
      }
      if (rows.length === 0) {
        toast.warning(`Aucun règlement enregistré en ${year}`);
        return;
      }
      downloadCsv(`livre-des-recettes-${year}.csv`, buildCsv(HEADER, rows));
    } catch (error) {
      toast.error(convexErrorMessage(error, "L'export du livre des recettes a échoué"));
    } finally {
      setPending(false);
    }
  };

  return (
    <Button variant="outline" onClick={() => void exportCsv()} disabled={pending}>
      <Download />
      {pending ? "Export en cours…" : "Exporter le livre des recettes (CSV)"}
    </Button>
  );
}
