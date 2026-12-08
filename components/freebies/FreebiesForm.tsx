"use client"

import { useEffect, useMemo, useState } from "react"
import { Button, TextField } from "../common"
import { getWheelGroupWithPrizes } from "@/firebase/firebase-spin-wheel"
import { LoadingSpinner } from "../icons"
import { WheelGroupWithPrizes } from "@/types/spin-wheel"
import { useAppStore } from "@/providers/app-store-provider"
import getDialogActions from "@/utils/dialog"
import { toast } from "sonner"
import Dialog from "../common/Dialog"
import { FormAction } from "@/types/common"
import Menu from "../common/Menu"
import { getClientAuth } from "@/firebase/init"
import SpineWheelPreview from "../spin-wheel/SpineWheelPreview"
import { freebiesFirebase } from "@/firebase/firebase-freebies"
import { Freebies } from "@/types/freebies"

const MODAL_ID = "freebies-form"
export const freebieDialogActions = getDialogActions(MODAL_ID)

const auth = getClientAuth()

const FreebiesForm = () => {
  const order = useAppStore((state) => state.currentOrder)
  const freebie = useAppStore((state) => state.freebie)
  const setFreebie = useAppStore((state) => state.setFreebie)
  const setFreebiesHistory = useAppStore((state) => state.setFreebiesHistory)
  const groups = useAppStore((state) => state.groupsWithPrizes)
  const setGroups = useAppStore((state) => state.setGroupsWithPrizes)
  const [wheelGroup, setWheelGroup] = useState<WheelGroupWithPrizes | null>(
    null
  )
  const [spinCount, setSpinCount] = useState<number>(3)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isFetching, setIsFetching] = useState<boolean>(false)

  useEffect(() => {
    if (!auth) {
      return
    }
    const fetchData = async () => {
      try {
        setIsFetching(true)
        const group = await getWheelGroupWithPrizes()
        setGroups(group)
        setWheelGroup(group[0] || null)
      } catch (error) {
        console.error(error)
      } finally {
        setIsFetching(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (
      freebie &&
      [FormAction.Create, FormAction.Update].includes(freebie?.type)
    ) {
      freebieDialogActions.open()
      if (freebie?.type === FormAction.Update) {
        setSpinCount(freebie.spinCount === undefined ? 3 : freebie.spinCount)
        const getCurrentGroup = groups.find(
          (g) => g.id === freebie.wheelGroupId
        )
        if (getCurrentGroup) setWheelGroup(getCurrentGroup)
      }
    }
  }, [freebie, groups])

  const groupsMenuActions = useMemo(
    () =>
      groups.map((group) => ({
        label: group.name,
        onClick: () => setWheelGroup(group),
      })),
    [groups]
  )

  const handleClose = () => {
    setWheelGroup(null)
    setFreebie(null)
    setSpinCount(3)
    freebieDialogActions.close()
  }

  const handleOnSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault() // stop the native submit / dialog auto-close
    try {
      // Don't allow to submit if the 2 data below is empty
      if (!order?.id || !wheelGroup?.id) return

      setIsSaving(true)
      let freebiesHistory: Freebies[] = []
      if (!!freebie?.id) {
        const spinRemaining =
          (freebie?.spinRemaining ?? 0) +
          (spinCount - (freebie?.spinCount ?? 0))
        const res = await freebiesFirebase.updateFreebie(order.id, {
          id: freebie?.id,
          wheelGroupId: wheelGroup.id,
          spinCount,
          spinRemaining,
        })
        if (!res) throw new Error("Failed to freebie")
        freebiesHistory = res
        toast.success("Freebie updated successfully", {
          toasterId: "bottom-right",
        })
      } else {
        const res = await freebiesFirebase.addFreebie(order.id, {
          wheelGroupId: wheelGroup.id,
          spinCount,
          spinRemaining: spinCount,
        })
        if (!res) throw new Error("Failed to add new order")
        freebiesHistory = res
        toast.success("Freebie created successfully", {
          toasterId: "bottom-right",
        })
      }

      setFreebiesHistory(freebiesHistory)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err), {
        toasterId: "bottom-right",
      })
    } finally {
      setIsSaving(false)
      handleClose()
    }
  }

  return (
    <Dialog id={MODAL_ID} popover="manual">
      <div className="dialog-content flex flex-col items-center justify-start w-full lg:w-1/2 max-h-[calc(100dvh-5%)] py-4 px-6 bg-gray-700 rounded-lg">
        <h2 className="flex-none text-2xl font-bold text-white">
          {freebie?.id ? "Update" : "Add"} Freebie
        </h2>
        <form
          onSubmit={handleOnSubmit}
          className="flex-1 flex flex-col gap-4 w-full max-h-full pt-4 overflow-hidden"
        >
          <Menu
            label={wheelGroup?.name || "Groups"}
            fullWidth
            position="bottom-left"
            items={groupsMenuActions}
            disabled={isFetching || groups.length === 0}
          />
          <TextField
            label="Spin Count"
            type="number"
            name="spinCount"
            value={spinCount || ""}
            onChange={(e) => setSpinCount(Number(e.target.value))}
            required
          />
          <SpineWheelPreview
            prizes={wheelGroup?.prizes}
            layout="row"
            isPreview
          />
          <div className="flex-none flex items-center justify-end gap-4 w-full">
            <Button
              type="button"
              variant="secondary"
              size="large"
              roundedSize="medium"
              onClick={handleClose}
            >
              Cancel
            </Button>
            <Button type="submit" size="large" roundedSize="medium">
              {isSaving ? (
                <>
                  <LoadingSpinner className="w-4 h-4 text-white animate-spin" />
                  Saving...
                </>
              ) : freebie?.id ? (
                "Save Freebie"
              ) : (
                "Add Freebie"
              )}
            </Button>
          </div>
        </form>
      </div>
    </Dialog>
  )
}

export default FreebiesForm
