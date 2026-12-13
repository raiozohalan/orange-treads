"use client"
import { useAppStore } from "@/providers/app-store-provider"
import SpinWheel from "../common/spin-wheel/SpinWheel"
import { Button, PercentageBar } from "../common"
import { AlertOctagon, Loader, Trash } from "react-feather"
import { updateWheelGroup } from "@/firebase/firebase-spin-wheel"
import { WheelPrize } from "@/types/spin-wheel"
import { useState } from "react"
import { toast } from "sonner"
import classNames from "@/utils/classNames"

type SpineWheelPreviewProps = {
  prizes?: WheelPrize[]
  /** When true, the prize list is read-only (no delete actions). */
  isPreview?: boolean
  /** "column": wheel on top, list below. "row": wheel on the left, list on the right. */
  layout?: "row" | "column"
  wheelSize?: number
}

const SpineWheelPreview = ({
  prizes = [],
  isPreview = false,
  layout = "column",
  wheelSize = 340,
}: SpineWheelPreviewProps) => {
  const isRow = layout === "row"

  return (
    <div className="h-full flex flex-col bg-gray-800 rounded-lg overflow-hidden">
      <h5 className="flex-none text-base font-bold text-white px-5 py-3 bg-gray-900/50">
        Wheel Preview
      </h5>
      <div
        className={classNames(
          "flex-1 px-5 py-3 max-h-full",
          isRow
            ? "flex flex-row items-stretch gap-5 overflow-hidden"
            : "overflow-y-auto"
        )}
      >
        <div
          className={classNames(
            "flex-none flex ",
            isRow ? "items-center" : "justify-center"
          )}
        >
          {prizes.length >= 2 ? (
            <SpinWheel
              size={wheelSize}
              prizes={prizes}
              onSpinEnd={(prize) => console.log("Winner:", prize)}
              className="flex-none"
            />
          ) : (
            <p
              className={classNames(
                "flex items-center text-sm text-white mt-2 px-3 py-2 bg-amber-500/40 rounded-md",
                isRow ? "w-[340px]" : ""
              )}
            >
              <AlertOctagon className="inline-block mr-2 flex-none" size={16} />
              Add at least 2 prizes to preview the spin wheel.
            </p>
          )}
        </div>
        <div
          className={classNames(
            "flex flex-col gap-1",
            isRow ? "flex-1 min-w-0 overflow-y-auto" : "mt-5"
          )}
        >
          <b className="flex items-center gap-1 text-sm text-gray-400">
            Prizes <span className="text-gray-500">({prizes.length})</span>
          </b>
          {prizes.map((prize, index) => (
            <PrizeItem
              key={prize.id + "-" + index}
              prize={prize}
              index={index}
              isPreview={isPreview}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

type PrizeItemProps = {
  prize: WheelPrize
  index: number
  isPreview?: boolean
}

const PrizeItem = ({ prize, index, isPreview = false }: PrizeItemProps) => {
  const currentGroup = useAppStore((state) => state.currentGroup)
  const setCurrentGroup = useAppStore((state) => state.setCurrentGroup)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDeletePrize = async (index: number) => {
    if (isPreview || !currentGroup) return
    try {
      setIsDeleting(true)
      const filteredPrize = currentGroup.prizes.reduce(
        ({ prizeIds, prizes }, curr, i) => {
          if (i !== index) {
            prizeIds.push(curr.id)
            prizes.push(curr)
          }
          return { prizeIds, prizes }
        },
        { prizeIds: [], prizes: [] } as {
          prizeIds: string[]
          prizes: WheelPrize[]
        }
      )

      await updateWheelGroup(currentGroup.id, {
        ...currentGroup,
        prizeIds: filteredPrize.prizeIds,
      })
      setCurrentGroup({ ...currentGroup, prizes: filteredPrize.prizes })
    } catch (error) {
      toast.error("Failed to delete prize. Please try again.", {
        toasterId: "bottom-right",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div
      className={classNames(
        "flex items-center justify-between gap-2 bg-gray-900 pl-3 py-2 rounded-lg",
        isPreview ? "pr-3" : "pr-2",
        isDeleting ? "opacity-50 pointer-events-none animate-pulse" : ""
      )}
    >
      <span className="text-sm text-gray-400">
        <span className="text-sm text-gray-600 mr-1">{index + 1}.</span>
        {prize.name}
      </span>
      <div className="flex-none flex items-center gap-1.5 w-[40%]">
        <PercentageBar
          percentage={prize.percentage}
          progressColor={prize.color}
        />
        {!isPreview && (
          <Button
            variant="secondary"
            size="small"
            className="px-1 py-1.5 bg-transparent"
            onClick={() => handleDeletePrize(index)}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader className="animate-spin" size={14} />
            ) : (
              <Trash size={14} />
            )}
          </Button>
        )}
      </div>
    </div>
  )
}

export default SpineWheelPreview
