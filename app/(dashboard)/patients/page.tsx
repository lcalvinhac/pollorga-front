import AddPatientButton from "../_components/add-patient-btn";
import PatientsList from "../_components/patients-list";
import SearchInput from "../_components/search-input";
import { PageHeader } from "@/components/layout/page-header";

export default function PatientsPage() {
  return (
    <div className="flex h-full flex-col gap-6 px-4 py-8 md:px-8">
      <PageHeader
        title="Patients"
        description="Suivi, dernier rendez-vous et état de facturation de chaque patient."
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
