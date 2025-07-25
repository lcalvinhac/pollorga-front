"use client"

import { UserButton } from "@clerk/nextjs";
import AddPatientButton from "../_components/add-patient-btn";
import PatientsList from "../_components/patients-list";
import SearchInput from "../_components/search-input";
import React from "react";

export default function PatientsPage() {

  return (
    <div className="flex-1 p-6 gap-8 flex flex-col h-full">
      <div className="flex justify-between items-center">
        <div className="w-full flex items-center gap-4">
            <SearchInput />
            <AddPatientButton />
        </div>
          <UserButton />
      </div>
      <PatientsList />
    </div>
  );
}
