"use client"

import { Button } from "@/components/ui/button";
import React, { useState } from "react";
import SeanceTable, { Seance } from "../components/seance-table";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import axios from "axios";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ChevronDown, Download, Send } from "lucide-react";
import html2pdf from "html2pdf.js";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmModal } from "@/components/modals/confirm-modal";
import { formatDateToFrLocale } from "@/lib/utils";

const BillingPage = () => {
    const router = useRouter();
    const { patientId } = useParams();
    const params = useSearchParams();
    const patient = useQuery(api.patients.get_by_id, { id: patientId as Id<"patients">})
    const patients = useQuery(api.patients.get_all);
    const updateSeance = useApiMutation(api.seance.update_billing);

    const [selectedSeances, setSelectedSeances] = useState<Seance[]>([]);
    const [selectedPatientId, setSelectedPatientId] = useState<string>(patientId as string);
    const [isNewPatient, setIsNewPatient] = useState(false);
    const [invoiceHTML, setInvoiceHTML] = useState<string | null>(null);
    const [isSendEnabled, setIsSendEnabled] = useState<boolean>(false)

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
            first_name: patient?.firstName,
            last_name: patient?.lastName,
            is_new: isNewPatient,
            seances: sortedSeances.map((seance) => ({
                date: formatDateToFrLocale(seance.date),
                type: seance.type,
                duration: parseInt(seance.duration)
            }))
        }

        try {
            const response = await axios.post(
                "https://gipqr664qltvefiyhf6dxgjcbm0rgufh.lambda-url.eu-west-3.on.aws/generate",
                invoiceData
            );
            setInvoiceHTML(response.data);
        } catch (error) {
            console.error("Error generating invoice:", error);
            toast.error("Erreur lors de la génération de la facture");
        }
    }

    const handleDownload = async () => {
        if (!invoiceHTML) {
            toast.warning("Veuillez générer la facture pour pouvoir la télécharger!")
            return;
        }

        try {
            // Create a temporary div to hold the invoice HTML
            const element = document.createElement('div');
            element.style.display = "padding: 40px;";
            element.innerHTML = invoiceHTML;

            const opt = {
                margin: 1,
                filename: `${patient?.lastName}_${patient?.firstName}.pdf`,
                image: { type: 'png', quality: 0.98 },
                html2canvas: { scale: 2 },
            };

            html2pdf().set(opt).from(element).save();
        } catch (error) {
            console.error("Le téléchargement a échoué", error);
            toast.error("Le téléchargement a échoué");
        }
    }

    const handleSendEmail = async () => {
        if (!invoiceHTML || !patient?.email) {
            toast.warning("Veuillez générer la facture et vérifier l'email du patient");
            return;
        }

        try {
            // Generate PDF
            const element = document.createElement('div');
            element.innerHTML = invoiceHTML;

            // Generate PDF as Blob
            const fileName = `${patient.lastName}_${patient.firstName}_${Date.now()}.pdf`;
            const pdfBlob = await html2pdf().set({
                margin: 1,
                filename: fileName,
                image: { type: 'jpeg', quality: 1 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'cm', format: 'a4', orientation: 'portrait' }
            }).from(element).outputPdf('blob');

            // Create FormData and append the file
            const formData = new FormData();
            formData.append('file', pdfBlob, fileName);
            formData.append('filename', fileName);

            // Upload to Vercel Blob through API route
            const uploadResponse = await fetch('/api/upload', {
                method: 'POST',
                body: formData,
            });

            if (!uploadResponse.ok) {
                throw new Error('Failed to upload file');
            }

            const { url } = await uploadResponse.json();

            const month = new Intl.DateTimeFormat('fr-FR', { month: 'long' })
                .format(new Date(selectedSeances[0].date))
                .charAt(0).toUpperCase() +
                new Intl.DateTimeFormat('fr-FR', { month: 'long' })
                .format(new Date(selectedSeances[0].date))
                .slice(1);

            const response = await fetch('/api/send', {
                method: "POST",
                body: JSON.stringify({
                    email: patient.email,
                    date: month,
                    message: document.querySelector("textarea")?.value,
                    pdfUrl: url, // Send the URL instead of base64
                }),
            });

            if (!response.ok) {
                throw new Error(response.statusText);
            }

            toast.success("Email envoyé avec succès!");
            setIsSendEnabled(false);
            selectedSeances.forEach((seance) => {
                seance.isBilled = true;
                updateSeance.mutate({ id: seance.id, isBilled: true });
            });


        } catch (error) {
            console.error("Erreur lors de l'envoi:", error);
            toast.error("L'envoi de l'email a échoué");
        }
    }

    return (
        <div className="flex h-full gap-8 p-6">
            {/* Left Section - Séance Selection */}
            <div className="w-1/2 flex flex-col h-full gap-8 overflow-auto no-scrollbar">

                {/* SeanceTable */}
                <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-center">
                        <h2 className="font-semibold text-2xl">Séances à facturer</h2>
                        <div className="flex gap-2">
                            <div className="space-y-2">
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

                    <div className="flex flex-col justify-center shadow-inset bg-white h-full p-4 gap-3 rounded-2xl">
                        <SeanceTable
                            patientId={patientId as string}
                            selectedSeances={selectedSeances}
                            setSelectedSeances={setSelectedSeances}
                            initialDate={params.get("date")}
                            />

                        {/* Check New Patient & Preview Button */}
                        <div className="flex items-center justify-between">
                            <div className="flex gap-2 items-center">
                                <Checkbox
                                    checked={isNewPatient}
                                    onCheckedChange={(checked: boolean) => setIsNewPatient(checked === true)}
                                />
                                <Label>Nouveau patient ?</Label>
                            </div>
                            <Button variant={"link"} onClick={handlePreview}>Prévisualiser</Button>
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
                                    <Send size={16}/>
                                    Envoyer
                                </Button>
                            </ConfirmModal>
                        )}
                        <Button className="w-full" onClick={handleDownload}>
                            <Download size={16}/>
                            Télécharger
                        </Button>
                    </div>
                </div>


                {/* Email Section */}
                <div className="flex flex-col gap-3 w-full">
                    <h2 className="flex gap-2 font-semibold text-2xl leading-5">
                        <ChevronDown className="cursor-pointer" onClick={() => setIsSendEnabled(!isSendEnabled)}/>
                        Envoyer un mail personnalisé
                    </h2>
                    {
                        isSendEnabled && (
                            <>
                                <Textarea className="bg-white" placeholder="Rédigez un message..." />
                                <Button onClick={handleSendEmail} type="submit">
                                    <Send size={16}/>
                                    Envoyer
                                </Button>
                            </>

                        )
                    }
                </div>
            </div>

            {/* Right Section - Invoice Preview */}
            <div className="w-1/2 p-4 bg-white shadow-md rounded-lg border overflow-y-auto h-full">
                {
                invoiceHTML ? (
                    <div dangerouslySetInnerHTML={{ __html: invoiceHTML }} />
                ) : (
                    <p className="text-gray-500 text-center py-10">Aucune facture générée.</p>
                )}
            </div>
        </div>
    )
}

export default BillingPage;