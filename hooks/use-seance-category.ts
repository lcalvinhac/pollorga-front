import { useCallback } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { seanceCategory, type TariffCategory } from "@/lib/pricing";

/**
 * Catégorie (bilan ou suivi) d'un type de séance d'après les tarifs du compte (étape F2.4) :
 * elle donne la couleur d'une séance (bleu pour un bilan, or pour un suivi). Tant que les tarifs
 * chargent, les types historiques gardent leur couleur (seanceCategory, lib/pricing.ts).
 * Les composants qui l'appellent partagent un seul abonnement à `tariffs.for_pricing`.
 */
export function useSeanceCategory(): (type: string) => TariffCategory {
    const tariffs = useQuery(api.tariffs.for_pricing, {});
    return useCallback((type: string) => seanceCategory(tariffs ?? [], type), [tariffs]);
}
