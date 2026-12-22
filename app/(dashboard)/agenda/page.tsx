import { PageContainer } from "@/components/layout/page-container";
import Agenda from "../_components/agenda";

const AgendaPage = () => {
    return (
        <PageContainer fill className="print:h-auto">
            <Agenda />
        </PageContainer>
    )
}

export default AgendaPage;
