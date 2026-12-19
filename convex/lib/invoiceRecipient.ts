/**
 * Destinataire de la facture (étape F1.4), partagé par app/api/send (adresse réellement utilisée,
 * lue côté serveur) et la page de facturation (adresse affichée dans la confirmation).
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */
import type { Doc } from "../_generated/dataModel";
import { EMAIL_PATTERN } from "./patientValidation";

export type InvoiceRecipient = {
    email: string;
    /** Nom du responsable légal quand la facture lui est adressée, sinon `undefined`. */
    guardianName?: string;
};

/**
 * L'e-mail du responsable légal s'il est renseigné, sinon celui du patient. `null` si l'adresse
 * retenue est vide ou mal formée (`EMAIL_PATTERN`) : on ne se rabat pas sur l'autre adresse.
 */
export function invoiceRecipient(patient: Pick<Doc<"patients">, "email" | "guardian">): InvoiceRecipient | null {
    const guardianEmail = patient.guardian?.email?.trim();
    const recipient: InvoiceRecipient = guardianEmail
        ? { email: guardianEmail, guardianName: patient.guardian?.name }
        : { email: patient.email.trim() };
    return EMAIL_PATTERN.test(recipient.email) ? recipient : null;
}
