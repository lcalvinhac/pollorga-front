import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { PatientsView } from "./components/patients-view";

export default function PatientsPage() {
  return (
    <PageContainer fill>
      <PageHeader
        title="Patients"
        description="Suivi, dernier rendez-vous et état de facturation de chaque patient."
      />
      <PatientsView />
    </PageContainer>
  );
}
