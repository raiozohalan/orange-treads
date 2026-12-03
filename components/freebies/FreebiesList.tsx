import { useEffect, useMemo } from "react"
import { Gift } from "react-feather"
import { useAppStore } from "@/providers/app-store-provider"
import { FreebiesItem } from "./FreebiesItem"
import { FormAction } from "@/types/common"
import { Freebies } from "@/types/freebies"
import { getDate } from "@/utils/timestamp"
import { freebiesFirebase } from "@/firebase/firebase-freebies"

export function FreebiesList() {
  const isFetchingCurrentOrder = useAppStore(
    (state) => state.isFetchingCurrentOrder
  )
  const currentOrder = useAppStore((state) => state.currentOrder)
  const freebiesHistory = useAppStore((state) => state.freebiesHistory)
  const setFreebiesHistory = useAppStore((state) => state.setFreebiesHistory)
  const setFreebie = useAppStore((state) => state.setFreebie)
  const groups = useAppStore((state) => state.groupsWithPrizes)
  const orderId = currentOrder?.id ?? ""

  useEffect(() => {
    const fetchHistory = async () => {
      if (currentOrder?.id) {
        const res = await freebiesFirebase.getFreebieHistory(currentOrder.id)
        if (res) setFreebiesHistory(res)
      }
    }

    fetchHistory()
  }, [currentOrder?.id])

  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups]
  )

  const sorted = useMemo(
    () =>
      [...(freebiesHistory ?? [])].sort((a, b) => {
        const dateA = getDate(a.dateCreated)
        const dateB = getDate(b.dateCreated)

        return (dateB?.getTime() ?? 0) - (dateA?.getTime() ?? 0)
      }),
    [freebiesHistory]
  )

  const onEdit = (freehie: Freebies) =>
    setFreebie({
      ...freehie,
      type: FormAction.Update,
    })

  const onDelete = (freehie: Freebies) =>
    setFreebie({
      ...freehie,
      type: FormAction.Delete,
    })

  if (freebiesHistory?.length === 0 || isFetchingCurrentOrder || !orderId) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-10 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-zinc-400">
          <Gift className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-zinc-300">No freebies yet</p>
        <p className="text-xs text-zinc-500">
          Added freebies and their spin results will show up here.
        </p>
      </div>
    )
  }

  const wonCount = freebiesHistory?.filter((f) => !!f.result).length

  return (
    <div className="space-y-3">
      {/* summary */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-semibold text-zinc-100">
          Freebies{" "}
          <span className="ml-1 rounded-full bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-400">
            {freebiesHistory?.length}
          </span>
        </h3>
        <p className="text-xs text-zinc-500">
          {wonCount} of {freebiesHistory?.length} spun
        </p>
      </div>

      <ul className="space-y-3">
        {sorted.map((freebie) => (
          <FreebiesItem
            key={freebie.id}
            orderId={orderId}
            freebie={freebie}
            group={groupMap.get(freebie.wheelGroupId)}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </div>
  )
}
