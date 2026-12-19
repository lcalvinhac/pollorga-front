import { NextResponse } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { validatePractitionerFields } from "@/convex/lib/practitionerValidation";
import { PROFILE_INCOMPLETE } from "@/lib/practitioner";

export type PractitionerProfile = Pick<
  Doc<"practitioners">,
  "name" | "profession" | "contactEmail" | "siret" | "adeliOrRpps" | "address"
> & {
  /** Facturer les absences non excusées (étape F1.2) ; absent du profil : non. */
  billMissedSeances: boolean;
};

/** Valeur facultative sans espaces superflus ; absente si vide. */
const optionalTrimmed = (value: string | undefined) => value?.trim() || undefined;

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
      siret: optionalTrimmed(profile.siret),
      adeliOrRpps: optionalTrimmed(profile.adeliOrRpps),
      address: optionalTrimmed(profile.address),
      billMissedSeances: profile.billMissedSeances === true,
    },
  };
}
