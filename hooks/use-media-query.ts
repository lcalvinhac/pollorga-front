import { useCallback, useSyncExternalStore } from "react";

/**
 * Vrai quand la media query correspond. Pendant le rendu serveur et l'hydratation,
 * renvoie `false` (rendu grand écran), puis la vraie valeur au rendu suivant.
 * Lors d'une navigation côté client (sans hydratation), la vraie valeur est
 * renvoyée dès le premier rendu.
 */
function useMediaQuery(query: string): boolean {
    const subscribe = useCallback((onChange: () => void) => {
        const media = window.matchMedia(query);
        media.addEventListener("change", onChange);
        return () => media.removeEventListener("change", onChange);
    }, [query]);

    return useSyncExternalStore(
        subscribe,
        () => window.matchMedia(query).matches,
        () => false,
    );
}

export default useMediaQuery;
