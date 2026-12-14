import { NextResponse } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { validatePractitionerFields } from "@/convex/lib/practitionerValidation";

/** Message affiché tel quel sur la page de facturation (réponse 409). */
export const PROFILE_INCOMPLETE = "Profil praticien incomplet";

export type PractitionerProfile = Pick<Doc<"practitioners">, "name" | "profession" | "contactEmail">;

/**
 * Lit le profil praticien de l'utilisateur connecté (le jeton Convex porte son identité).
 * Retourne le profil, ou une réponse 409 s'il est absent ou incomplet.
 * Les autres erreurs (réseau, Convex) sont propagées à l'appelant.
 */
export async function readPractitionerProfile(
  token: string,
): Promise<{ profile: PractitionerProfile } | { response: NextResponse }> {
  const profile = await fetchQuery(api.practitioners.get, {}, { token });
  if (!profile || Object.keys(validatePractitionerFields(profile)).length > 0) {
    return { response: NextResponse.json({ error: PROFILE_INCOMPLETE }, { status: 409 }) };
  }
  return {
    profile: {
      name: profile.name.trim(),
      profession: profile.profession.trim(),
      contactEmail: profile.contactEmail.trim(),
    },
  };
}
