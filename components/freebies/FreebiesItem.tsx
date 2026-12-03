import { useState } from "react"
import { Timestamp } from "firebase/firestore"
import {
  Gift,
  Edit2 as Pencil,
  Trash2,
  Award as Trophy,
  Clock as Hourglass,
  Share2,
  Check,
  RotateCw,
} from "react-feather"
import dayjs from "dayjs"
import { Freebies } from "@/types/freebies"
import { WheelGroupWithPrizes } from "@/types/spin-wheel"
import { Button } from "../common"
import { toast } from "sonner"

interface FreebiesItemProps {
  orderId: string
  freebie: Freebies
  group?: WheelGroupWithPrizes
  onEdit?: (freebie: Freebies) => void
  onDelete?: (freebie: Freebies) => void
}

const formatDate = (ts?: Timestamp) =>
  ts?.toDate ? dayjs(ts.toDate()).format("MMMM DD, YYYY h:mm A") : "—"

const getShareUrl = (orderId: string, freebieId: string) => {
  const domain =
    process.env.NEXT_PUBLIC_APP_URL ??
    (typeof window !== "undefined" ? window.location.origin : "")
  return `${domain}/freebie/${orderId}/${freebieId}`
}

export function FreebiesItem({
  orderId,
  freebie,
  group,
  onEdit,
  onDelete,
}: FreebiesItemProps) {
  const [copied, setCopied] = useState(false)

  const { result, spinCount = 0, spinRemaining } = freebie
  const remaining = spinRemaining ?? spinCount
  const used = Math.max(spinCount - remaining, 0)
  const remainingPct = spinCount > 0 ? (remaining / spinCount) * 100 : 0
  const exhausted = spinCount > 0 && remaining <= 0

  const handleShare = async () => {
    if (freebie?.id === undefined) {
      toast.error("Freebie ID is undefined. Cannot share.", {
        toasterId: "bottom-right",
      })
      return
    }
    const url = getShareUrl(orderId, freebie.id)

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: group?.name ?? "Freebie",
          text: "Spin the wheel for your freebie!",
          url,
        })
        return
      } catch (err) {
        // user closed the share sheet, nothing to do
        if ((err as Error).name === "AbortError") return
      }
    }

    // fallback: copy the link
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt("Copy this link", url)
    }
  }

  return (
    <li
      className={`group relative overflow-hidden rounded-xl border transition-colors ${
        result
          ? "border-emerald-500/30 bg-linear-to-br from-emerald-500/10 via-zinc-900 to-zinc-900"
          : "border-zinc-800 bg-zinc-900 hover:border-zinc-700"
      }`}
    >
      {/* left accent bar */}
      <span
        className={`absolute inset-y-0 left-0 w-1 rounded-r-full ${
          result ? "bg-emerald-500" : "bg-zinc-700"
        }`}
      />

      <div className="space-y-4 p-4 pl-6">
        {/* header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300">
              <Gift className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {/* <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Template
              </p> */}
              <p className="truncate text-sm font-semibold text-zinc-100">
                {group?.name ?? "Unknown template"}
              </p>
              <div className="text-xs text-zinc-500">
                Added {formatDate(freebie.dateCreated)}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {result ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 h-[30px] text-xs font-medium text-emerald-300 ring-1 ring-inset ring-emerald-500/30">
                <Trophy className="h-3 w-3" />
                Won
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 h-[30px] text-xs font-medium text-amber-300 ring-1 ring-inset ring-amber-500/25">
                <Hourglass className="h-3 w-3" />
                Pending
              </span>
            )}

            {!result && (
              <>
                {orderId && !exhausted && (
                  <Button
                    type="button"
                    aria-label="Share freebie"
                    title={copied ? "Link copied" : "Share"}
                    onClick={handleShare}
                    className={`rounded-md border p-1.5! aspect-square transition-colors ${
                      copied
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:border-sky-500/60 hover:bg-sky-500/20"
                    }`}
                  >
                    {copied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Share2 className="h-4 w-4" />
                    )}
                  </Button>
                )}

                {onEdit && (
                  <Button
                    type="button"
                    aria-label="Edit freebie"
                    title="Edit"
                    onClick={() => onEdit(freebie)}
                    className="rounded-md border border-zinc-700 bg-zinc-800/60 p-1.5! aspect-square text-zinc-300 transition-colors hover:border-zinc-500 hover:bg-zinc-700 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                {onDelete && (
                  <Button
                    type="button"
                    aria-label="Delete freebie"
                    title="Delete"
                    onClick={() => onDelete(freebie)}
                    className="rounded-md border border-red-500/30 bg-red-500/10 p-1.5! aspect-square text-red-400 transition-colors hover:border-red-500/60 hover:bg-red-500/20 hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* result */}
        {result ? (
          <div className="flex items-center gap-4 rounded-lg border border-white/5 bg-black/20 p-3">
            <div
              className="relative h-18 w-18 p-2 shrink-0 overflow-hidden rounded-lg ring-2 bg-emerald-400 ring-emerald-500/20"
            >
              {result?.image ? (
                <img
                  src={result.image}
                  alt={result.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-white/80">
                  <Gift className="h-6 w-6" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                Prize won
              </p>
              <p className="truncate text-base font-semibold text-zinc-50">
                {result?.name ?? "Unknown prize"}
              </p>
              <p className="text-xs text-zinc-500">{formatDate(result.date)}</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-zinc-800 px-3 py-3 text-xs text-zinc-500">
            <Hourglass className="h-4 w-4 shrink-0" />
            Waiting for the wheel to be spun.
          </div>
        )}

        {/* spins */}
        {!result && (
          <div className="w-full lg:w-1/2 rounded-lg border border-zinc-800 bg-black/20 p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium uppercase tracking-wider text-zinc-500">
                <RotateCw className="h-3.5 w-3.5" />
                Spins
              </span>
              <span
                className={`font-semibold ${
                  exhausted ? "text-red-400" : "text-zinc-200"
                }`}
              >
                {remaining}
                <span className="font-normal text-zinc-500">
                  {" "}
                  / {spinCount} left
                </span>
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${remainingPct}%`,
                  backgroundColor: exhausted ? "#ef4444" : "#10b981",
                }}
              />
            </div>

            <p className="mt-2 text-[11px] text-zinc-500">
              {used} used · {remaining} remaining
            </p>
          </div>
        )}
      </div>
    </li>
  )
}
