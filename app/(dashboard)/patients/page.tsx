import { PageHeader } from "@/components/layout/page-header";
import { PatientsView } from "./components/patients-view";

export default function PatientsPage() {
  return (
    <div className="flex h-full flex-col gap-6 px-4 py-8 md:px-8">
      <PageHeader
        title="Patients"
        description="Suivi, dernier rendez-vous et état de facturation de chaque patient."
      />
      <PatientsView />
    </div>
  );
}
