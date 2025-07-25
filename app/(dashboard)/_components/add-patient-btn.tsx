import { Button } from "@/components/ui/button"
import { usePatientModal } from "@/store/use-patient-modal"
import { Plus } from "lucide-react"

const AddPatientButton = () => {
  const { onOpen } = usePatientModal()

  return (
    <Button variant={"default"} onClick={() => onOpen()} className="h-10 flex items-center">
      <Plus size={24} />
      <p className="">
        Ajouter un patient
      </p>
    </Button>
  )
}

export default AddPatientButton;