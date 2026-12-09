"use client"

import { Gift } from "react-feather"
import AddTabButton from "./AddTabButton"
import type { OrderTabDefinition } from "./types"
import { useAppStore } from "@/providers/app-store-provider"
import { FormAction } from "@/types/common"
import { FreebiesList } from "@/components/freebies/FreebiesList"
import ConfirmationModal from "@/components/common/ConfirmationModal"
import { freebiesFirebase } from "@/firebase/firebase-freebies"

const Content = () => <FreebiesList />

const Summary = () => null

const AddButton = () => {
  const currentOrder = useAppStore((state) => state.currentOrder)
  const setFreebiesHistory = useAppStore((state) => state.setFreebiesHistory)
  const freebie = useAppStore((state) => state.freebie)
  const setFreebie = useAppStore((state) => state.setFreebie)

  const handleDeleteFreebie = async () => {
    if (!freebie?.id || !currentOrder?.id) return

    const result = await freebiesFirebase.deleteFreebie(
      currentOrder.id,
      freebie.id
    )
    if (result) {
      setFreebiesHistory(result)
    }
    setFreebie(null)
  }

  return (
    <>
      <ConfirmationModal
        id="delete-payment"
        variant="danger"
        open={freebie?.type === FormAction.Delete}
        title="Delete Freebie"
        warning="This action cannot be undone. Please proceed with caution."
        content={
          <>
            Are you sure you want to delete this
            {freebie?.id && (
              <>
                {" "}
                (Freebie ID: <b>{freebie.id}</b>)
              </>
            )}
            ?
            <br />
          </>
        }
        onSuccessAwait={handleDeleteFreebie}
        onCancel={() => setFreebie(null)}
      />
      <AddTabButton
        label="Add Freebie"
        onClick={() =>
          setFreebie({
            type: FormAction.Create,
            wheelGroupId: "",
            spinCount: 3,
            spinRemaining: 3,
          })
        }
      />
    </>
  )
}

export const FreebiesTab: OrderTabDefinition = {
  id: "freebies",
  label: "Freebies",
  icon: <Gift size={16} />,
  Content,
  Summary,
  AddButton,
}
