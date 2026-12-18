"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { CircleAlertIcon } from "lucide-react";
import { api } from "@/convex/_generated/api";

/** Invite à remplir le profil praticien tant qu'il manque : les factures en ont besoin. */
const PractitionerProfileBanner = () => {
  const profile = useQuery(api.practitioners.get, {});

  // `undefined` pendant le chargement : rien à afficher avant de savoir.
  if (profile !== null) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-foreground"
    >
      {/* mt-0.5 : centre l'icône (16 px) sur la première ligne de texte (20 px). */}
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {/* Phrase et lien partagent une colonne : sur téléphone, le lien passe sous la phrase, aligné sur elle. */}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-2">
        <p className="min-w-0 flex-1 basis-60">
          Votre profil praticien n&apos;est pas rempli : il est nécessaire pour signer vos factures et vos e-mails.
        </p>
        <Link href="/settings" className="font-medium underline underline-offset-4 hover:opacity-80">
          Compléter mon profil
        </Link>
      </div>
    </div>
  );
};

export default PractitionerProfileBanner;
