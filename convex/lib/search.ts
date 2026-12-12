import type { Doc } from "../_generated/dataModel";

/**
 * Recherche de patients partagée par les queries Convex.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */

/** Normalise un texte pour la recherche : sans accents, espaces réduits, en minuscules. */
export const normalizeSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

/** Filtre les patients sur le prénom, le nom, ou les deux dans un sens ou dans l'autre. */
export function filterPatientsBySearch(
  patients: Doc<"patients">[],
  rawSearch: string,
): Doc<"patients">[] {
  const search = normalizeSearch(rawSearch);
  if (search === "") {
    return patients;
  }

  return patients.filter((patient) => {
    const firstName = normalizeSearch(patient.firstName);
    const lastName = normalizeSearch(patient.lastName);
    return (
      firstName.includes(search) ||
      lastName.includes(search) ||
      `${firstName} ${lastName}`.includes(search) ||
      `${lastName} ${firstName}`.includes(search)
    );
  });
}
