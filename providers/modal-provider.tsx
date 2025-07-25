"use client"

import PatientCreateModal from "@/components/modals/patient-create-modal"
import { useEffect, useState } from "react"


export const ModalProvider = () => {

  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])
  if (!isMounted) {
    return null;
  }
  return (
    <>
      <PatientCreateModal />
    </>
  )
}