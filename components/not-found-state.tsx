import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NotFoundStateProps {
    title: string;
    description: string;
    backHref: string;
    backLabel: string;
}

/** Page ou ressource introuvable : message en français et lien de retour. */
export const NotFoundState = ({ title, description, backHref, backLabel }: NotFoundStateProps) => (
    <div className="flex h-full items-center justify-center p-8">
        <div className="flex max-w-sm flex-col items-center gap-4 rounded-xl border border-dashed bg-card p-12 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
            <Button asChild variant="outline">
                <Link href={backHref}>
                    <ArrowLeft />
                    {backLabel}
                </Link>
            </Button>
        </div>
    </div>
);
