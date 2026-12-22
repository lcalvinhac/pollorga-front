"use client"

import { Button } from "@/components/ui/button";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import SeanceTable from "../components/seance-table";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { toast } from "sonner";
import { ChevronDown, Download, Eye, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { NativeSelect } from "@/components/ui/native-select";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { formatMonth, parseLocalDate } from "@/lib/utils";
import { compareSeanceDateTime } from "@/lib/seance";
import { LoadingSpinner } from "@/components/auth/loading";
import { PROFILE_INCOMPLETE } from "@/lib/practitioner";
import { invoiceRecipient } from "@/convex/lib/invoiceRecipient";
import { NotFoundState } from "@/components/not-found-state";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { formatEuros } from "@/lib/billing";
import { ReminderButton } from "../components/reminder-button";

// Erreur dont le message vient du code (textes fixes de /api/generate-invoice ou /api/generate-pdf) : affichable tel quel.
class PdfGenerationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "PdfGenerationError";
    }
}

// Profil praticien absent ou incomplet au moment d'attribuer le numéro (téléchargement, envoi).
class ProfileIncompleteError extends Error {
    constructor() {
        super(PROFILE_INCOMPLETE);
        this.name = "ProfileIncompleteError";
    }
}

// 409 de /api/generate-invoice ou /api/send dont le corps est PROFILE_INCOMPLETE : le profil praticien
// manque ou est incomplet. Le corps est lu sur une copie : l'appelant peut encore lire la réponse.
async function isProfileIncomplete(response: Response): Promise<boolean> {
    if (response.status !== 409) return false;
    const body = (await response.clone().json().catch(() => ({}))) as { error?: unknown };
    return body.error === PROFILE_INCOMPLETE;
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

// Délai entre le dernier changement du sélecteur patient et la navigation (voir son onChange).
const PATIENT_SWITCH_DELAY_MS = 700;

const BillingPage = () => {
    const router = useRouter();
    // L'id vient de l'URL : find_by_route_id renvoie null s'il est mal formé ou inconnu,
    // et les queries qui attendent un Id<"patients"> attendent le patient chargé.
    const { patientId } = useParams<{ patientId: string }>();
    const params = useSearchParams();
    const patient = useQuery(api.patients.find_by_route_id, { id: patientId });
    const patients = useQuery(api.patients.get, { search: "" });
    // Par nom puis prénom : patients.get renvoie l'ordre de création, inutilisable avec une longue liste.
    const sortedPatients = useMemo(
        () =>
            patients &&
            [...patients].sort(
                (a, b) =>
                    a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr"),
            ),
        [patients],
    );
    const markBilled = useApiMutation(api.seance.mark_billed);
    // Séances au tarif « nouveau patient » : règle unique côté Convex (voir lib/pricing.ts).
    const newPatientSeanceIds = useQuery(
        api.seance.get_new_patient_seance_ids,
        patient ? { patientId: patient._id } : "skip",
    );
    // Le profil est imprimé dans la facture : un aperçu fait avec un ancien profil n'est plus valable.
    const practitioner = useQuery(api.practitioners.get);

    const [selectedSeances, setSelectedSeances] = useState<Doc<"seances">[]>([]);
    const [selectedPatientId, setSelectedPatientId] = useState<string>(patientId);
    const [invoiceHTML, setInvoiceHTML] = useState<string | null>(null);
    const [isSendEnabled, setIsSendEnabled] = useState<boolean>(false)
    const [isSending, setIsSending] = useState<boolean>(false);
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    // PDF (base64) de la facture numérotée correspondant à l'aperçu courant : téléchargement et
    // envoi le réutilisent au lieu de relancer Chromium. La clé `html` (l'aperçu) invalide le
    // cache dès que l'aperçu change.
    const pdfCache = useRef<{ html: string; pdf: Promise<RenderedPdf> } | null>(null);
    // Sous `lg`, l'aperçu est sous le formulaire : on l'amène à l'écran après « Prévisualiser ».
    const previewRef = useRef<HTMLDivElement>(null);
    // Liste fermée, chaque lettre tapée change la valeur : on navigue PATIENT_SWITCH_DELAY_MS après
    // le dernier changement, pour qu'un nom tapé en entier ne passe pas par les patients
    // intermédiaires. Le délai vaut aussi pour un choix à la souris (onChange du sélecteur patient).
    const navigateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (navigateTimer.current) clearTimeout(navigateTimer.current);
    }, []);
    // Entre le choix et l'arrivée sur la nouvelle page (délai + navigation), la liste nomme déjà le
    // patient suivant mais la page agit encore sur l'actuel.
    const isSwitchingPatient = selectedPatientId !== patientId;
    // Un seul bouton navy à la fois : « Prévisualiser » tant qu'il n'y a pas d'aperçu, puis « Envoyer ».
    const hasPreview = invoiceHTML !== null;

    // Toute modification de la sélection (ou du changement de mois dans SeanceTable) rend
    // l'aperçu obsolète : on l'efface pour ne pas envoyer une facture qui ne correspond plus
    // aux séances marquées facturées. Référence stable : SeanceTable l'utilise dans un useEffect.
    const updateSelectedSeances = useCallback((seances: Doc<"seances">[]) => {
        setSelectedSeances(seances);
        setInvoiceHTML(null);
        pdfCache.current = null;
    }, []);

    // Le tarif « nouveau patient » est réactif (création/suppression d'une séance antérieure) :
    // un aperçu calculé avec l'ancienne liste n'est plus valable. Clé par contenu, pas par référence.
    // Même chose quand le profil praticien change (par ex. modifié dans un autre onglet).
    const newPatientKey = newPatientSeanceIds?.join(",");
    const practitionerKey = practitioner
        ? [
              practitioner.name,
              practitioner.profession,
              practitioner.contactEmail,
              practitioner.siret,
              practitioner.adeliOrRpps,
              practitioner.address,
              String(practitioner.billMissedSeances === true),
          ].join("\n")
        : practitioner;
    useEffect(() => {
        setInvoiceHTML(null);
        pdfCache.current = null;
    }, [newPatientKey, practitionerKey]);

    // Sans profil, ni l'aperçu ni l'envoi ne sont possibles : on renvoie vers les paramètres.
    const showProfileIncomplete = useCallback(() => {
        toast.error(PROFILE_INCOMPLETE, {
            description: "Renseignez votre profil pour générer et envoyer vos factures.",
            action: { label: "Compléter", onClick: () => router.push("/settings") },
        });
    }, [router]);

    const alreadyBilled: boolean = selectedSeances.some((seance) => seance.isBilled);

    // Étape F3.2 : une relance d'impayé passe uniquement par ReminderButton (app/api/send, mode
    // `reminder`), comme dans la liste « Impayés ». Ici, pour la facture du mois facturé (celui de
    // la première séance, comme fetchInvoice) quand la sélection contient des séances déjà facturées.
    const firstSelected = alreadyBilled ? [...selectedSeances].sort(compareSeanceDateTime)[0] : undefined;
    const billedPeriod = firstSelected ? parseLocalDate(firstSelected.date) : null;
    const reminderStatus = useQuery(
        api.invoices.reminder_status,
        patient && billedPeriod
            ? { patientId: patient._id, year: billedPeriod.getFullYear(), month: billedPeriod.getMonth() + 1 }
            : "skip",
    );

    if (patient === undefined) return null;
    if (patient === null) {
        return (
            <NotFoundState
                title="Patient introuvable"
                description="Ce patient n'existe pas ou a été supprimé."
                backHref="/facturation"
                backLabel="Retour à la facturation"
            />
        );
    }

    // Les deux chemins d'envoi passent par la même confirmation, qui affiche le destinataire
    // (désactivée tant qu'il n'y a ni aperçu ni adresse e-mail valide). Étape F1.4 : même règle
    // que /api/send, qui choisit l'adresse côté serveur (responsable légal, sinon patient).
    const recipient = invoiceRecipient(patient);
    // Séances déjà facturées : la facture est renvoyée (copie), ce n'est pas une relance.
    const sendHeader = alreadyBilled ? "Renvoyer la facture par e-mail ?" : "Envoyer la facture par e-mail";
    const recipientLabel = recipient
        ? `${recipient.email}${recipient.guardianName ? ` (responsable légal : ${recipient.guardianName})` : ""}`
        : "";
    const sendDescription = `${alreadyBilled ? "Ces séances ont déjà été facturées : la facture sera renvoyée, sans changer leur état « payé ». Pour réclamer un impayé, utilisez « Relancer ». " : ""}Envoyer à ${recipientLabel} ?`;

    // Requête vers /api/generate-invoice pour la sélection courante. Le mois facturé est celui
    // de la première séance (toutes viennent du mois affiché par SeanceTable). `issue` : attribuer
    // le numéro de facture ; l'aperçu ne l'attribue jamais.
    const fetchInvoice = (issue: boolean) => {
        const sortedSeances = [...selectedSeances].sort(compareSeanceDateTime);
        const period = parseLocalDate(sortedSeances[0]?.date ?? "");

        const invoiceData = {
            patientId: patient._id,
            year: period.getFullYear(),
            month: period.getMonth() + 1,
            issue,
            firstName: patient.firstName,
            lastName: patient.lastName,
            seances: sortedSeances.map((seance) => ({
                date: seance.date,
                type: seance.type,
                duration: seance.duration,
                isNew: newPatientSeanceIds?.includes(seance._id) === true,
                attendance: seance.attendance,
            }))
        }

        return fetch("/api/generate-invoice", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(invoiceData)
        });
    };

    const handlePreview = async () => {
        if (selectedSeances.length === 0) {
            toast.warning("Sélectionnez au moins une séance");
            return;
        }

        try {
            const response = await fetchInvoice(false);

            if (await isProfileIncomplete(response)) {
                setInvoiceHTML(null);
                pdfCache.current = null;
                showProfileIncomplete();
                return;
            }
            if (!response.ok) {
                // La route ne renvoie que des messages fixes (séance sans tarif, absence non facturée...).
                const body = (await response.json().catch(() => ({}))) as { error?: unknown };
                throw new PdfGenerationError(
                    typeof body.error === "string" ? body.error : "Impossible de générer la facture",
                );
            }
            const { html } = (await response.json()) as { html: string };
            setInvoiceHTML(html);
            const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            previewRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
        } catch (error) {
            console.error("Error generating invoice:", error);
            toast.error(error instanceof PdfGenerationError
                ? `La génération de la facture a échoué : ${error.message}`
                : "La génération de la facture a échoué. Réessayez.");
        }
    }

    // `html` : l'aperçu courant (sans numéro), clé du cache. Le PDF est rendu à partir de la
    // facture numérotée (issue: true) ; invoices.issue renvoie le numéro déjà attribué pour ce
    // patient et ce mois, donc téléchargement et envoi impriment le même numéro.
    const getPdf = (html: string): Promise<RenderedPdf> => {
        if (pdfCache.current?.html === html) {
            return pdfCache.current.pdf;
        }
        const pdf = (async () => {
            const invoiceResponse = await fetchInvoice(true);
            if (await isProfileIncomplete(invoiceResponse)) {
                throw new ProfileIncompleteError();
            }
            if (!invoiceResponse.ok) {
                // La route ne renvoie que des messages fixes (patient introuvable, séance sans tarif...).
                const body = (await invoiceResponse.json().catch(() => ({}))) as { error?: unknown };
                throw new PdfGenerationError(
                    typeof body.error === "string" ? body.error : `Impossible de générer la facture (${invoiceResponse.status})`,
                );
            }
            const { html: issuedHtml } = (await invoiceResponse.json()) as { html: string };

            const response = await fetch("/api/generate-pdf", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ htmlContent: issuedHtml }),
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
            toast.warning("Prévisualisez la facture avant de la télécharger");
            return;
        }

        setIsDownloading(true);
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
            if (error instanceof ProfileIncompleteError) {
                showProfileIncomplete();
                return;
            }
            console.error("Le téléchargement a échoué", error);
            toast.error(error instanceof PdfGenerationError ? `Le téléchargement a échoué : ${error.message}` : "Le téléchargement a échoué. Réessayez.");
        } finally {
            setIsDownloading(false);
        }
    };

    const handleSendEmail = async () => {
        setIsSending(true);

        const firstSeance = selectedSeances[0];
        if (!firstSeance) {
            toast.warning("Sélectionnez au moins une séance");
            setIsSending(false);
            return;
        }
        if (!invoiceHTML || !recipient) {
            toast.warning("Prévisualisez la facture et vérifiez l'e-mail du destinataire");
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

            if (await isProfileIncomplete(emailResponse)) {
                showProfileIncomplete();
                return;
            }
            if (!emailResponse.ok) {
                const error = (await emailResponse.json()) as { error?: string };
                throw new Error(error.error || emailResponse.statusText);
            }

            toast.success(`Facture envoyée à ${recipient.email}`);
            setIsSendEnabled(false);

            // Une seule mutation (transaction) : toutes les séances sont marquées ou aucune.
            try {
                await markBilled.mutate({ ids: selectedSeances.map((seance) => seance._id) });
            } catch (error) {
                console.error("Marquage facturé échoué:", error);
                toast.warning("E-mail envoyé, mais les séances n'ont pas pu être marquées comme facturées. Ne renvoyez pas la facture : réessayez le marquage ou corrigez-le à la main.");
            }
        } catch (error) {
            if (error instanceof ProfileIncompleteError) {
                showProfileIncomplete();
                return;
            }
            console.error("Erreur lors de l'envoi:", error);
            toast.error(error instanceof PdfGenerationError ? `L'envoi de l'e-mail a échoué : ${error.message}` : "L'envoi de l'e-mail a échoué. Réessayez.");
        } finally {
            setIsSending(false);
        }
    }

    return (
        // Below lg the page scrolls as one; from lg the left column scrolls inside its own box.
        <PageContainer className="lg:h-full lg:min-h-0">
            {isSending && (
                <LoadingSpinner size={64} variant="fullscreen" text="Envoi de l'e-mail en cours…"/>
            )}
            <PageHeader
                title={`Facturation de ${patient.firstName} ${patient.lastName}`}
                description="Sélectionnez les séances à inclure dans la facture."
                actions={
                    <NativeSelect
                        className="w-[220px]"
                        aria-label="Patient"
                        placeholder="Sélectionner un patient…"
                        value={selectedPatientId ?? ""}
                        onChange={(e) => {
                            const nextId = e.target.value;
                            setSelectedPatientId(nextId);
                            if (navigateTimer.current) clearTimeout(navigateTimer.current);
                            navigateTimer.current = setTimeout(() => {
                                navigateTimer.current = null;
                                if (nextId !== patientId) router.push(`/facturation/${nextId}`);
                            }, PATIENT_SWITCH_DELAY_MS);
                        }}
                        onKeyDown={(e) => {
                            // Liste fermée, une flèche change la valeur dans certains navigateurs : on
                            // parcourrait les patients et la page changerait après le délai. Elle ouvre
                            // donc la liste pour choisir.
                            if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.altKey) return;
                            if (!("showPicker" in e.currentTarget)) return;
                            e.preventDefault();
                            e.currentTarget.showPicker();
                        }}
                    >
                        {sortedPatients?.map((patient) => (
                            <option key={patient._id} value={patient._id} className="text-foreground">
                                {patient.firstName} {patient.lastName}
                            </option>
                        ))}
                    </NativeSelect>
                }
            />
            <div className="grid grid-cols-1 gap-6 lg:min-h-0 lg:flex-1 lg:grid-cols-2">
                {/* Left Section - Séance Selection */}
                <div className="flex flex-col gap-8 no-scrollbar lg:min-h-0 lg:overflow-auto">

                    {/* SeanceTable */}
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card">
                            <SeanceTable
                                patientId={patient._id}
                                selectedSeances={selectedSeances}
                                setSelectedSeances={updateSelectedSeances}
                                initialDate={params.get("date")}
                                billMissedSeances={practitioner === undefined ? undefined : practitioner?.billMissedSeances === true}
                                />

                            {/* Preview Button: the main action until a preview exists, then « Envoyer » takes over. */}
                            <div className="flex items-center justify-end border-t pt-4">
                                <Button variant={hasPreview ? "outline" : "default"} onClick={handlePreview} disabled={newPatientSeanceIds === undefined || isSwitchingPatient}>
                                    <Eye />
                                    Prévisualiser la facture
                                </Button>
                            </div>
                        </div>
                        {/* Download Button */}
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                            {!isSendEnabled && (
                                <ConfirmModal
                                    header={sendHeader}
                                    description={sendDescription}
                                    onConfirm={handleSendEmail}
                                    disabled={!invoiceHTML || !recipient || isSwitchingPatient}
                                >
                                    <Button variant={hasPreview ? "default" : "outline"} className="w-full">
                                        <Send />
                                        Envoyer par e-mail
                                    </Button>
                                </ConfirmModal>
                            )}
                            <Button variant="outline" className="w-full" onClick={handleDownload} disabled={isDownloading || isSwitchingPatient}>
                                <Download />
                                {isDownloading ? "Génération du PDF…" : "Télécharger le PDF"}
                            </Button>
                        </div>
                        {reminderStatus && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 shadow-card">
                                <p className="text-sm text-muted-foreground">
                                    Facture {reminderStatus.number} : reste dû {formatEuros(reminderStatus.amountDue)}.
                                </p>
                                <ReminderButton
                                    invoiceId={reminderStatus.invoiceId}
                                    number={reminderStatus.number}
                                    amountDue={reminderStatus.amountDue}
                                    missingTariffCount={reminderStatus.missingTariffCount}
                                    lastReminderAt={reminderStatus.lastReminderAt}
                                    patientName={`${patient.firstName} ${patient.lastName}`}
                                    hasRecipient={recipient !== null}
                                    disabled={isSwitchingPatient}
                                />
                            </div>
                        )}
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
                                Envoyer un e-mail personnalisé
                            </button>
                        </h2>
                        {
                            isSendEnabled && (
                                <>
                                    <Textarea className="min-h-32" placeholder="Rédigez un message…" aria-label="Message personnalisé" />
                                    <ConfirmModal
                                        header={sendHeader}
                                        description={sendDescription}
                                        onConfirm={handleSendEmail}
                                        disabled={!invoiceHTML || !recipient || isSwitchingPatient}
                                    >
                                        <Button type="button" variant={hasPreview ? "default" : "outline"} className="self-start">
                                            <Send />
                                            Envoyer avec ce message
                                        </Button>
                                    </ConfirmModal>
                                </>

                            )
                        }
                    </div>
                </div>

                {/* Right Section - Invoice Preview */}
                <div ref={previewRef} className="h-full min-h-[480px] overflow-y-auto rounded-xl border bg-card p-6 shadow-card">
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
        </PageContainer>
    )
}

export default BillingPage;