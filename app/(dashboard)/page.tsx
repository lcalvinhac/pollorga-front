import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import TodayLabel from "./_components/today-label";
import TodayOverview from "./_components/today-overview";

const sections = [
  {
    title: "Agenda",
    text: "Consultez et organisez vos rendez-vous de la semaine.",
    cta: "Ouvrir l'agenda",
    href: "/agenda",
    image: "/agenda.svg",
  },
  {
    title: "Patients",
    text: "Retrouvez chaque patient, son suivi et ses notes de séance.",
    cta: "Voir la patientèle",
    href: "/patients",
    image: "/patients.svg",
  },
  {
    title: "Facturation",
    text: "Suivez les séances facturées, payées et celles qui restent à facturer.",
    cta: "Voir la facturation",
    href: "/facturation",
    image: "/facturation.svg",
  },
];

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-8">
      <header className="flex flex-col gap-1">
        <TodayLabel className="text-sm font-medium text-brand" />
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Bienvenue sur Pollorga</h1>
        <p className="hidden max-w-xl text-sm text-muted-foreground sm:block">
          L&apos;agenda, la patientèle et la facturation du cabinet, au même endroit.
        </p>
      </header>

      <TodayOverview />

      {/* Sur téléphone, les cartes se réduisent à une ligne : la page tient à peu près sur un écran. */}
      <nav aria-label="Sections" className="grid gap-3 md:grid-cols-3 md:gap-4">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group flex items-center gap-3 overflow-hidden rounded-xl border bg-card shadow-card transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift md:flex-col md:items-stretch md:gap-0"
          >
            <div className="hidden overflow-hidden border-b bg-muted md:block">
              <Image
                src={section.image}
                alt=""
                width={512}
                height={288}
                className="aspect-[2/1] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 px-4 py-3 md:p-4">
              <h2 className="text-base font-semibold">{section.title}</h2>
              <p className="hidden text-sm text-muted-foreground md:block">{section.text}</p>
              <span className="mt-auto hidden items-center gap-1.5 pt-2 text-sm font-medium text-brand md:flex">
                <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-200 group-hover:bg-[length:100%_1px]">
                  {section.cta}
                </span>
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
            <ArrowRight className="mr-4 size-4 shrink-0 text-brand md:hidden" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
