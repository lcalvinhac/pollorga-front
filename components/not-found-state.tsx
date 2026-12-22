import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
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
        <EmptyState
            icon={SearchX}
            title={description}
            action={
                <Button asChild variant="outline">
                    <Link href={backHref}>
                        <ArrowLeft />
                        {backLabel}
                    </Link>
                </Button>
            }
        />
    </PageContainer>
);
