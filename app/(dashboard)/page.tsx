"use client"

import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React from "react";

export default function DashboardPage() {

  const router = useRouter();

  return (
    <div className="flex flex-col justify-around h-full px-16 py-32">
        <div className="text-center py-6">
          <p className="font-black text-4xl">Bienvenue sur Pollorga!</p>
        </div>

        <div className="flex gap-4 items-start">
          {/* Agenda Card */}
          <div className="flex flex-1 flex-col gap-4 p-4">
            <h2 className="font-bold text-xl">Agenda</h2>
            <Image
              src={"/agenda.svg"}
              alt="Agenda"
              width={512}
              height={288}
              className="shadow-md rounded-lg border p-1"
            />
            <div className="flex flex-col h-[96px] justify-between">
              <p>Consultez et organisez vos rendez-vous...</p>
              <Button variant={"link"} onClick={() => router.push("/agenda")} className="flex items-center gap-2 justify-start pl-0">
                Aller à l&apos;agenda
                <ArrowRight size={16}/>
              </Button>
            </div>
          </div>
          {/* Patients Card */}
          <div className="flex flex-1 flex-col gap-4 p-4">
            <h2 className="font-bold text-xl">Patients</h2>
            <Image
              src={"/patients.svg"}
              alt="Patients"
              width={512}
              height={288}
              className="shadow-md rounded-lg border p-1"
            />
            <div className="flex flex-col h-[96px] justify-between">
              <p>Gérez simplement votre patientèle.</p>
              <Button variant={"link"} onClick={() => router.push("/patients")} className="flex items-center gap-2 justify-start pl-0">
                Aller à la patientèle
                <ArrowRight size={16}/>
              </Button>
            </div>
          </div>
          {/* Facturation Card */}
          <div className="flex flex-1 flex-col gap-4 p-4">
            <h2 className="font-bold text-xl">Facturation</h2>
            <Image
              src={"/facturation.svg"}
              alt="Facturation"
              width={512}
              height={288}
              className="shadow-md rounded-lg border p-1 hover:opacity-70"
            />
            <div className="flex flex-col h-[96px] justify-between">
              <p>Suivez en direct l&apos;état de vos finances, et le statut de facturation de vos patients.</p>
              <Button variant={"link"} onClick={() => router.push("/facturation")} className="flex items-center gap-2 justify-start pl-0">
                Aller à la facturation
                <ArrowRight size={16}/>
              </Button>
            </div>
          </div>
        </div>
    </div>
  );
}
