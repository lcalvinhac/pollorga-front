"use client"

import { Button } from "@/components/ui/button"
import { usePatientModal } from "@/store/use-patient-modal"
import { Plus } from "lucide-react"

const AddPatientButton = () => {
  const { onOpen } = usePatientModal()

  return (
    <Button onClick={() => onOpen()}>
      <Plus />
      Ajouter un patient
    </Button>
  )
}

export default AddPatientButton;