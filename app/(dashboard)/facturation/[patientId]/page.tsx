"use client"

import { Button } from "@/components/ui/button";
import React, { useCallback, useRef, useState } from "react";
import SeanceTable from "../components/seance-table";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ChevronDown, Download, Eye, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { formatMonth } from "@/lib/utils";
import { LoadingSpinner } from "@/components/auth/loading";

// Erreur dont le message vient du code (textes fixes de /api/generate-pdf) : affichable tel quel.
class PdfGenerationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "PdfGenerationError";
    }
}

type RenderedPdf = { base64: string; bytes: Uint8Array<ArrayBuffer> };

// Décode le base64 et vérifie l'en-tête "%PDF-" : un contenu invalide rejette au lieu d'être mis en cache.
function decodePdf(base64: string): Uint8Array<ArrayBuffer> {
    let binary: string;
    try {
        binary = atob(base64);
    } catch {
        throw new PdfGenerationError("Le contenu du PDF est invalide");
    }
    if (!binary.startsWith("%PDF-")) {
        throw new PdfGenerationError("Le contenu du PDF est invalide");
    }
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

const BillingPage = () => {
    const router = useRouter();
    const { patientId } = useParams<{ patientId: Id<"patients"> }>();
    const params = useSearchParams();
    const patient = useQuery(api.patients.get_by_id, { id: patientId })
    const patients = useQuery(api.patients.get_all);
    const markBilled = useApiMutation(api.seance.mark_billed);

    const [selectedSeances, setSelectedSeances] = useState<Doc<"seances">[]>([]);
    const [selectedPatientId, setSelectedPatientId] = useState<string>(patientId);
    const [isNewPatient, setIsNewPatient] = useState(false);
    const [invoiceHTML, setInvoiceHTML] = useState<string | null>(null);
    const [isSendEnabled, setIsSendEnabled] = useState<boolean>(false)
    const [isSending, setIsSending] = useState<boolean>(false);
    // PDF (base64) rendu pour le HTML courant : téléchargement et envoi le réutilisent
    // au lieu de relancer Chromium. La clé `html` invalide le cache dès que l'aperçu change.
    const pdfCache = useRef<{ html: string; pdf: Promise<RenderedPdf> } | null>(null);

    // Toute modification de la sélection (ou du changement de mois dans SeanceTable) rend
    // l'aperçu obsolète : on l'efface pour ne pas envoyer une facture qui ne correspond plus
    // aux séances marquées facturées. Référence stable : SeanceTable l'utilise dans un useEffect.
    const updateSelectedSeances = useCallback((seances: Doc<"seances">[]) => {
        setSelectedSeances(seances);
        setInvoiceHTML(null);
        pdfCache.current = null;
    }, []);

    const alreadyBilled: boolean = selectedSeances.some((seance) => seance.isBilled);

    if (!patient) return null;

    const handlePreview = async () => {
        if (selectedSeances.length === 0) {
            toast.warning("Aucune séance sélectionnée!")
            return;
        }

        // Sort seances by date and time before sending
        const sortedSeances = [...selectedSeances].sort((a, b) => {
            const dateComparison = a.date.localeCompare(b.date);
            return dateComparison !== 0 ? dateComparison : a.time.localeCompare(b.time);
        });

        const invoiceData = {
            firstName: patient?.firstName,
            lastName: patient?.lastName,
            isNew: isNewPatient,
            seances: sortedSeances.map((seance) => ({
                date: seance.date,
                type: seance.type,
                duration: parseInt(seance.duration)
            }))
        }

        try {
            const response = await fetch("/api/generate-invoice", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(invoiceData)
            });

            if (!response.ok) {
                throw new Error("Impossible de générer la facture");
            }
            const { html } = (await response.json()) as { html: string };
            setInvoiceHTML(html);
        } catch (error) {
            console.error("Error generating invoice:", error);
            toast.error("Erreur lors de la génération de la facture");
        }
    }

    const getPdf = (html: string): Promise<RenderedPdf> => {
        if (pdfCache.current?.html === html) {
            return pdfCache.current.pdf;
        }
        const pdf = (async () => {
            const response = await fetch("/api/generate-pdf", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ htmlContent: html }),
            });
            if (!response.ok) {
                // La route ne renvoie que des messages fixes (aucune donnée patient).
                const body = (await response.json().catch(() => ({}))) as { error?: unknown };
                throw new PdfGenerationError(
                    typeof body.error === "string" ? body.error : `Impossible de générer le fichier PDF (${response.status})`,
                );
            }
            const { pdf: pdfBase64 } = (await response.json()) as { pdf?: string };
            if (!pdfBase64) {
                throw new PdfGenerationError("Le contenu du PDF est vide");
            }
            return { base64: pdfBase64, bytes: decodePdf(pdfBase64) };
        })();
        const entry = { html, pdf };
        pdfCache.current = entry;
        // Un échec ne reste pas en cache : le prochain clic relance la génération.
        pdf.catch(() => {
            if (pdfCache.current === entry) pdfCache.current = null;
        });
        return pdf;
    };

    const handleDownload = async () => {
        if (!invoiceHTML) {
            toast.warning("Veuillez générer la facture pour pouvoir la télécharger!");
            return;
        }

        try {
            const { bytes } = await getPdf(invoiceHTML);
            const pdfBlob = new Blob([bytes], { type: "application/pdf" });

            // Create a link to download the PDF
            const url = URL.createObjectURL(pdfBlob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${patient?.lastName}_${patient?.firstName}.pdf`;
            link.click();
            // Libère le blob une fois le téléchargement lancé.
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
            console.error("Le téléchargement a échoué", error);
            toast.error(error instanceof PdfGenerationError ? `Le téléchargement a échoué : ${error.message}` : "Le téléchargement a échoué");
        }
    };

    const handleSendEmail = async () => {
        setIsSending(true);

        const firstSeance = selectedSeances[0];
        if (!firstSeance) {
            toast.warning("Aucune séance sélectionnée!");
            setIsSending(false);
            return;
        }
        if (!invoiceHTML || !patient?.email) {
            toast.warning("Veuillez générer la facture et vérifier l'email du patient");
            setIsSending(false);
            return;
        }

        try {
            const { base64: pdfBase64 } = await getPdf(invoiceHTML);

            const emailResponse = await fetch("/api/send", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    patientId: patient._id,
                    date: formatMonth(firstSeance.date),
                    message: document.querySelector("textarea")?.value || "",
                    pdfContent: pdfBase64
                }),
            });

            if (!emailResponse.ok) {
                const error = (await emailResponse.json()) as { error?: string };
                throw new Error(error.error || emailResponse.statusText);
            }

            toast.success("Email envoyé avec succès!");
            setIsSendEnabled(false);

            // Une seule mutation (transaction) : toutes les séances sont marquées ou aucune.
            try {
                await markBilled.mutate({ ids: selectedSeances.map((seance) => seance._id) });
            } catch (error) {
                console.error("Marquage facturé échoué:", error);
                toast.warning("Email envoyé, mais les séances n'ont pas pu être marquées comme facturées. Ne renvoyez pas la facture : réessayez le marquage ou corrigez-le à la main.");
            }
        } catch (error) {
            console.error("Erreur lors de l'envoi:", error);
            toast.error(error instanceof PdfGenerationError ? `L'envoi de l'email a échoué : ${error.message}` : "L'envoi de l'email a échoué");
        } finally {
            setIsSending(false);
        }
    }

    return (
        <div className="grid h-full grid-cols-1 gap-6 p-8 lg:grid-cols-2">
            {isSending && (
                <LoadingSpinner size={64} variant="fullscreen" text={"Envoi du mail en cours..."}/>
            )}
            {/* Left Section - Séance Selection */}
            <div className="flex min-h-0 flex-col gap-8 overflow-auto no-scrollbar">

                {/* SeanceTable */}
                <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex flex-col gap-1">
                            <h1 className="text-2xl font-semibold tracking-tight">Séances à facturer</h1>
                            <p className="text-sm text-muted-foreground">Sélectionnez les séances à inclure dans la facture.</p>
                        </div>
                        <div className="flex gap-2">
                            <div className="min-w-[220px]">
                                <Select
                                    onValueChange={(value) => {
                                        setSelectedPatientId(value);
                                        router.push(`/facturation/${value}`);
                                    }}
                                    value={selectedPatientId}
                                >
                                    <SelectTrigger >
                                        <SelectValue placeholder="Sélectionner un patient..." />
                                    </SelectTrigger>
                                    <SelectContent className="">
                                        {patients?.map((patient) => (
                                            <SelectItem key={patient._id} value={patient._id}>
                                                {patient.firstName} {patient.lastName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card">
                        <SeanceTable
                            patientId={patientId}
                            selectedSeances={selectedSeances}
                            setSelectedSeances={updateSelectedSeances}
                            initialDate={params.get("date")}
                            />

                        {/* Check New Patient & Preview Button */}
                        <div className="flex items-center justify-between border-t pt-4">
                            <div className="flex gap-2 items-center">
                                <Checkbox
                                    id="new-patient"
                                    checked={isNewPatient}
                                    onCheckedChange={(checked: boolean) => {
                                        setIsNewPatient(checked === true);
                                        // Le tarif change : l'aperçu existant n'est plus valable.
                                        setInvoiceHTML(null);
                                        pdfCache.current = null;
                                    }}
                                />
                                <Label htmlFor="new-patient">Nouveau patient</Label>
                            </div>
                            <Button variant="secondary" onClick={handlePreview}>
                                <Eye />
                                Prévisualiser la facture
                            </Button>
                        </div>
                    </div>
                    {/* Download Button */}
                    <div className="flex items-center gap-4">
                        {!isSendEnabled && (
                            <ConfirmModal
                                header={alreadyBilled ? "Envoyer un mail de relance ?" : "Envoyer la facture par email"}
                                description={alreadyBilled ? "Ces séances ont déjà été facturées. Voulez-vous envoyer une relance ?" : "Êtes-vous prêt à envoyer la facture par email ?"}
                                onConfirm={handleSendEmail}
                                disabled={!invoiceHTML}
                            >
                                <Button className="w-full">
                                    <Send />
                                    Envoyer par email
                                </Button>
                            </ConfirmModal>
                        )}
                        <Button variant="outline" className="w-full" onClick={handleDownload}>
                            <Download />
                            Télécharger le PDF
                        </Button>
                    </div>
                </div>


                {/* Email Section */}
                <div className="flex flex-col gap-3 w-full">
                    <h2>
                        <button
                            type="button"
                            aria-expanded={isSendEnabled}
                            onClick={() => setIsSendEnabled(!isSendEnabled)}
                            className="flex items-center gap-2 text-lg font-semibold transition-colors hover:text-brand"
                        >
                            <ChevronDown className={cn("size-5 transition-transform duration-200", isSendEnabled && "rotate-180")} />
                            Envoyer un mail personnalisé
                        </button>
                    </h2>
                    {
                        isSendEnabled && (
                            <>
                                <Textarea className="min-h-32 bg-card" placeholder="Rédigez un message…" aria-label="Message personnalisé" />
                                <Button onClick={handleSendEmail} type="submit" className="self-start">
                                    <Send />
                                    Envoyer avec ce message
                                </Button>
                            </>

                        )
                    }
                </div>
            </div>

            {/* Right Section - Invoice Preview */}
            <div className="h-full min-h-[480px] overflow-y-auto rounded-xl border bg-card p-6 shadow-card">
                {
                invoiceHTML ? (
                    // sandbox="" : pas de script, origine opaque, styles isolés de la page.
                    <iframe
                        title="Aperçu de la facture"
                        sandbox=""
                        srcDoc={invoiceHTML}
                        className="h-full min-h-[432px] w-full border-0"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                        <p className="font-medium">Aucune facture générée</p>
                        <p className="max-w-xs text-sm text-muted-foreground">
                            Sélectionnez des séances puis cliquez sur « Prévisualiser la facture ».
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}

export default BillingPage;