"use client"

import { convexErrorMessage } from "@/lib/convex-error";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

interface DashboardErrorProps {
    error: Error & { digest?: string };
    reset: () => void;
}

/**
 * Error boundary des pages du dashboard : une query Convex en erreur (ex. "Non autorisé"
 * pendant le rafraîchissement du jeton Clerk) n'efface plus la page entière, la barre
 * latérale reste affichée. Rien n'est logué : l'erreur peut contenir des données patient.
 */
const DashboardError = ({ error, reset }: DashboardErrorProps) => {
    // Les ConvexError portent un message destiné à l'utilisateur (en français) ;
    // les autres erreurs restent génériques.
    const message = convexErrorMessage(error, "Les données n'ont pas pu être chargées.");

    return (
        <PageContainer>
            <PageHeader title="Une erreur est survenue" />
            <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card p-12 text-center">
                <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
                <Button onClick={reset}>Réessayer</Button>
            </div>
        </PageContainer>
    );
};

export default DashboardError;
