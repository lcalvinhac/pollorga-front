import { useCallback, useSyncExternalStore } from "react";

/**
 * Vrai quand la media query correspond. Côté serveur (et au premier rendu
 * hydraté), renvoie `false` : le rendu par défaut est celui du grand écran.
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
