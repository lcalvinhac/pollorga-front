import { NotFoundState } from "@/components/not-found-state";

// Route inconnue : remplace la page 404 anglaise de Next.
const NotFound = () => (
    <div className="h-screen">
        <NotFoundState
            title="Page introuvable"
            description="Cette page n'existe pas ou a été déplacée."
            backHref="/"
            backLabel="Retour à l'accueil"
        />
    </div>
);

export default NotFound;
