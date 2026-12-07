"use client"

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { capitalize } from "@/lib/utils";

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
  const today = capitalize(
    new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
  );

  return (
    <div className="mx-auto flex h-full w-full max-w-6xl flex-col justify-center gap-10 px-8 py-12">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-medium text-brand">{today}</p>
        <h1 className="text-4xl font-semibold tracking-tight">Bienvenue sur Pollorga</h1>
        <p className="max-w-xl text-muted-foreground">
          L&apos;agenda, la patientèle et la facturation du cabinet, au même endroit.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        {sections.map((section) => (
          <Link
            key={section.href}
            href={section.href}
            className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-lift"
          >
            <div className="overflow-hidden border-b bg-muted">
              <Image
                src={section.image}
                alt=""
                width={512}
                height={288}
                className="aspect-[16/9] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-1 flex-col gap-2 p-5">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              <p className="text-sm text-muted-foreground">{section.text}</p>
              <span className="mt-auto flex items-center gap-1.5 pt-3 text-sm font-medium text-brand">
                <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-200 group-hover:bg-[length:100%_1px]">
                  {section.cta}
                </span>
                <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
