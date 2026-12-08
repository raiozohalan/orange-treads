"use client"

import React, { useEffect, useId, useState } from "react"
import { Button, TextField } from "../common"
import getDialogActions from "@/utils/dialog"
import Dialog from "../common/Dialog"
import { TabList } from "./ShoeSizesTab"
import {
  WatchProduct,
  WatchMovement,
  WatchDisplay,
  ProductType,
} from "@/types/products"
import productsFirebase from "@/firebase/firebase-products"
import { toast } from "sonner"
import { LoadingSpinner } from "../icons"
import { useAppStore } from "@/providers/app-store-provider"

const createInitialOrder = (): WatchProduct => ({
  type: ProductType.Watch,
  name: "",
  supplierName: "",
  supplierPrice: "",
  sellingPrice: "",
  watchMovement: WatchMovement.Automatic,
  wathDisplay: WatchDisplay.Analog,
})

const amountFields = [
  ["supplierPrice", "Supplier Price"],
  ["sellingPrice", "Selling Price"],
] as const

const watchMovement = Object.values(WatchMovement).map((d) => ({
  id: d,
  label: d,
}))
const watchDisplay = Object.values(WatchDisplay).map((d) => ({
  id: d,
  label: d,
}))

export interface ShoesFormProps {
  data?: WatchProduct | null
  onClose?: () => void
}

const MODAL_ID = "watch-form"
const dialogActions = getDialogActions(MODAL_ID)

const WatchForm = ({ data, onClose }: ShoesFormProps) => {
  const uid = useId()
  const addProduct = useAppStore((state) => state.addProduct)
  const updateProduct = useAppStore((state) => state.updateProduct)
  const setCurrentProduct = useAppStore((state) => state.setCurrentProduct)
  const watchMovementId = `${uid}-watch-movement`
  const watchDisplayId = `${uid}-watch-display`
  const [watch, setWatch] = useState<WatchProduct>(data ?? createInitialOrder)
  const [isSaving, setIsSaving] = useState<boolean>(false)

  // This useEffect is for updating the watch production only and will not handle the add shoe product
  useEffect(() => {
    if (data?.id) {
      dialogActions.open()
      setWatch(data)
    }
  }, [data?.id])

  const onChangeShoe = (newData: Partial<WatchProduct>) =>
    setWatch((previous) => ({ ...previous, ...newData }))

  const handleFormChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const target = e.target
    const field = target.name as keyof WatchProduct
    let value: WatchProduct[keyof WatchProduct] = target.value
    if (target instanceof HTMLInputElement && target.type === "number") {
      value = Number(target.value)
    }

    onChangeShoe({ [field]: value })
  }

  const handleClose = () => {
    setWatch(createInitialOrder())
    onClose?.()
    setCurrentProduct(null)
    dialogActions.close()
  }

  const handleOnSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      setIsSaving(true)
      const { id: productId, ...payload } = watch
      if (productId) {
        const res = await productsFirebase.updateProduct(productId, payload)
        if (!res) {
          throw new Error("Failed to update the product")
        }

        updateProduct({ id: productId, ...watch })
        // TODO: update the production list
        toast.success("Product updated successfully", {
          toasterId: "bottom-right",
        })
      } else {
        const res = await productsFirebase.addNewProduct(payload)

        if (!res) {
          throw new Error("Failed to add new product")
        }

        addProduct({ id: res, ...payload })
        // TODO: Add this product to product list state
        toast.success("Product created successfully", {
          toasterId: "bottom-right",
        })
      }
      handleClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err), {
        toasterId: "bottom-right",
      })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog id={MODAL_ID} popover="manual">
      <div className="dialog-content flex flex-col items-start w-full max-w-2xl min-0 max-h-[94vh] rounded-lg">
        <h2 className="flex-none text-xl font-bold text-white px-6 py-4">
          {watch.id ? "Edit Watch" : "Add Watch"}
        </h2>
        <form
          onSubmit={handleOnSubmit}
          className="flex-1 flex flex-col gap-4 w-full max-h-full px-6 pb-6 overflow-y-auto"
        >
          <fieldset disabled={isSaving} className="contents">
            <div className="grid grid-cols-2 gap-5 mt-2">
              <TextField
                label="Name"
                name="name"
                value={watch.name}
                onChange={handleFormChange}
                required
              />
              <TextField
                label="Supplier Name"
                name="supplierName"
                value={watch.supplierName}
                onChange={handleFormChange}
                required
              />
              {amountFields.map(([field, label]) => (
                <TextField
                  key={field}
                  label={label}
                  name={field}
                  type="number"
                  min="0"
                  step="0.01"
                  value={watch[field]}
                  onChange={handleFormChange}
                  required
                />
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-400">Concentration:</label>
              <TabList
                label="Watch Movement"
                baseId={watchMovementId}
                tabs={watchMovement}
                selected={watch.watchMovement}
                onSelectAction={(id) =>
                  setWatch((prev) => ({
                    ...prev,
                    watchMovement: id as WatchMovement,
                  }))
                }
                className="w-fit! bg-gray-600/70!"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm text-gray-400">Scent Family:</label>
              <TabList
                label="Watch Display"
                baseId={watchDisplayId}
                tabs={watchDisplay}
                selected={watch.wathDisplay}
                onSelectAction={(id) =>
                  setWatch((prev) => ({
                    ...prev,
                    wathDisplay: id as WatchDisplay,
                  }))
                }
                className="w-fit! bg-gray-600/70!"
              />
            </div>
            <div className="flex gap-3 mt-4">
              <Button
                type="button"
                variant="secondary"
                size="xl"
                fullWidth
                onClick={handleClose}
              >
                Cancel
              </Button>
              <Button type="submit" size="xl" fullWidth>
                {isSaving ? (
                  <>
                    <LoadingSpinner className="w-4 h-4 text-white animate-spin" />{" "}
                    Saving...
                  </>
                ) : watch.id ? (
                  "Save Changes"
                ) : (
                  "Create Product"
                )}
              </Button>
            </div>
          </fieldset>
        </form>
      </div>
    </Dialog>
  )
}

export default WatchForm
