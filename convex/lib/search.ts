import type { Doc } from "../_generated/dataModel";

/**
 * Recherche de patients partagée par les queries Convex.
 * Ce module n'exporte aucune query/mutation : il n'est pas appelable depuis le client.
 */

/**
 * Normalise un texte pour la recherche : sans accents ni apostrophes, espaces réduits, en minuscules.
 * Les apostrophes sont retirées pour que "obrien" trouve "O'Brien" et "ndiaye" trouve "N'Diaye".
 */
export const normalizeSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/['\u2019`]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

/**
 * Filtre les patients sur le prénom, le nom, ou les deux dans un sens ou dans l'autre.
 * Avec `includeEmail`, l'email est aussi recherché (liste des patients).
 */
export function filterPatientsBySearch(
  patients: Doc<"patients">[],
  rawSearch: string,
  options: { includeEmail?: boolean } = {},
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
      `${lastName} ${firstName}`.includes(search) ||
      (options.includeEmail === true && normalizeSearch(patient.email).includes(search))
    );
  });
}
