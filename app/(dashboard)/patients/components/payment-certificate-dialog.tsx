"use client";

import { useId, useState } from "react";
import { useQuery } from "convex/react";
import { toast } from "sonner";
import { Download, FileCheck } from "lucide-react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatEuros } from "@/lib/billing";
import { PROFILE_INCOMPLETE } from "@/lib/practitioner";
import { formatDate, formatDateToFrLocale } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";

/** Années proposées : l'année en cours et les précédentes. */
const YEAR_COUNT = 6;

// Message fixe d'une route app/api (aucune donnée patient) : affichable tel quel.
async function routeError(response: Response, fallback: string): Promise<string> {
  const body = (await response.json().catch(() => ({}))) as { error?: unknown };
  return typeof body.error === "string" ? body.error : fallback;
}

// Décode le base64 et vérifie l'en-tête "%PDF-", comme la page de facturation.
function decodePdf(base64: string): Uint8Array<ArrayBuffer> | null {
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    return null;
  }
  if (!binary.startsWith("%PDF-")) return null;
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** Nom de fichier sans caractères gênants (le nom du patient vient de la saisie). */
const safeFilePart = (value: string) => value.replace(/[^\p{L}\p{N}_-]+/gu, "_");

interface PaymentCertificateDialogProps {
  patientId: Id<"patients">;
  firstName: string;
  lastName: string;
}

/**
 * « Attestation de paiement » (étape F3.4) : séances payées d'une année, avec leur montant et le
 * total, signées de l'identité du praticien, en PDF pour la mutuelle. Le PDF est généré à la
 * demande (/api/generate-certificate puis /api/generate-pdf) et n'est pas conservé.
 */
export function PaymentCertificateDialog({ patientId, firstName, lastName }: PaymentCertificateDialogProps) {
  const yearId = useId();
  const [open, setOpen] = useState(false);
  const [today] = useState(() => formatDate(new Date()));
  const currentYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(currentYear);
  const [downloading, setDownloading] = useState(false);

  const summary = useQuery(api.payments.certificate, open ? { patientId, year, today } : "skip");

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const htmlResponse = await fetch("/api/generate-certificate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId, year, today }),
      });
      if (!htmlResponse.ok) {
        const message = await routeError(htmlResponse, "Impossible de générer l'attestation");
        toast.error(
          message === PROFILE_INCOMPLETE
            ? "Complétez votre profil praticien dans les paramètres avant de générer l'attestation"
            : `La génération de l'attestation a échoué : ${message}`,
        );
        return;
      }
      const { html } = (await htmlResponse.json()) as { html: string };

      const pdfResponse = await fetch("/api/generate-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ htmlContent: html }),
      });
      if (!pdfResponse.ok) {
        toast.error(`La génération du PDF a échoué : ${await routeError(pdfResponse, "Impossible de générer le PDF")}`);
        return;
      }
      const { pdf } = (await pdfResponse.json()) as { pdf?: string };
      const bytes = pdf ? decodePdf(pdf) : null;
      if (!bytes) {
        toast.error("La génération du PDF a échoué : le contenu du PDF est invalide");
        return;
      }

      const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `attestation_paiement_${year}_${safeFilePart(lastName)}_${safeFilePart(firstName)}.pdf`;
      link.click();
      // Libère le blob une fois le téléchargement lancé.
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      // Pas de détail : l'erreur ne contient que le type (réseau, JSON).
      console.error("Attestation de paiement : échec", error instanceof Error ? error.name : "unknown");
      toast.error("La génération de l'attestation a échoué. Réessayez.");
    } finally {
      setDownloading(false);
    }
  };

  const canDownload = summary !== undefined && summary.seances.length > 0 && summary.missingTariffDates.length === 0;
  const differs = summary !== undefined && summary.seances.length > 0 && summary.total !== summary.paymentsTotal;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <FileCheck />
          Attestation de paiement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Attestation de paiement</DialogTitle>
          <DialogDescription>
            Séances payées de {firstName} {lastName} sur une année, pour la mutuelle.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="space-y-2">
            <Label htmlFor={yearId} className="text-xs font-normal">Année</Label>
            <NativeSelect
              id={yearId}
              value={String(year)}
              disabled={downloading}
              onChange={(e) => setYear(Number(e.target.value))}
            >
              {Array.from({ length: YEAR_COUNT }, (_, index) => currentYear - index).map((value) => (
                <option key={value} value={value}>{value}</option>
              ))}
            </NativeSelect>
          </div>

          {summary === undefined ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-40" />
            </div>
          ) : summary.seances.length === 0 && summary.missingTariffDates.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune séance payée en {year}.</p>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              <p>
                {summary.seances.length > 1 ? `${summary.seances.length} séances payées` : `${summary.seances.length} séance payée`}
                {" "}pour un total de <span className="font-medium tabular">{formatEuros(summary.total)}</span>.
              </p>
              {summary.missingTariffDates.length > 0 && (
                <p className="text-destructive">
                  Tarif manquant pour les séances du {summary.missingTariffDates.map(formatDateToFrLocale).join(", ")} :
                  ajoutez le tarif dans les paramètres pour générer l&apos;attestation.
                </p>
              )}
              {differs && (
                <p className="text-muted-foreground">
                  Règlements enregistrés en {year} : <span className="tabular">{formatEuros(summary.paymentsTotal)}</span>.
                  {summary.withoutPaymentCount > 0 &&
                    ` ${summary.withoutPaymentCount > 1 ? `${summary.withoutPaymentCount} séances sont payées` : "1 séance est payée"} sans règlement enregistré (paiement direct ou marquée payée avant le suivi des règlements).`}
                  {" "}Un règlement partiel ne paie pas encore de séance, et un règlement peut porter sur une séance d&apos;une autre année.
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="link">Fermer</Button>
          </DialogClose>
          <Button type="button" disabled={!canDownload || downloading} onClick={() => void handleDownload()}>
            <Download />
            {downloading ? "Génération du PDF…" : "Télécharger le PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
