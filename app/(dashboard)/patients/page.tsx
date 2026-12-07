"use client"

import { UserButton } from "@clerk/nextjs";
import AddPatientButton from "../_components/add-patient-btn";
import PatientsList from "../_components/patients-list";
import SearchInput from "../_components/search-input";
import { PageHeader } from "@/components/layout/page-header";
import React from "react";

export default function PatientsPage() {

  return (
    <div className="flex h-full flex-col gap-6 p-8">
      <PageHeader
        title="Patients"
        description="Suivi, dernier rendez-vous et état de facturation de chaque patient."
        actions={<UserButton />}
      />
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput />
        <AddPatientButton />
      </div>
      <div className="min-h-0 flex-1">
        <PatientsList />
      </div>
    </div>
  );
}
