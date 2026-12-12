"use client"

import { capitalize } from "@/lib/utils";

// Composant client : la date du jour doit être celle du navigateur (fuseau local),
// pas celle du serveur au moment du rendu ou du build.
const TodayLabel = ({ className }: { className?: string }) => {
  const today = capitalize(
    new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
  );

  return <p className={className} suppressHydrationWarning>{today}</p>;
};

export default TodayLabel;
