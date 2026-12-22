import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

interface NotFoundStateProps {
    title: string;
    description: string;
    backHref: string;
    backLabel: string;
}

/** Page ou ressource introuvable : message en français et lien de retour. */
export const NotFoundState = ({ title, description, backHref, backLabel }: NotFoundStateProps) => (
    <PageContainer>
        <PageHeader title={title} />
        <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed bg-card p-12 text-center">
            <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
            <Button asChild variant="outline">
                <Link href={backHref}>
                    <ArrowLeft />
                    {backLabel}
                </Link>
            </Button>
        </div>
    </PageContainer>
);
