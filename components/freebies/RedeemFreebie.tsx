"use client"

import { useEffect, useState } from "react"
import SpinWheel, { Prize } from "../common/spin-wheel/SpinWheel"
import { getPublicWheelGroupPrizes } from "@/firebase/firebase-spin-wheel"
import { WheelGroupWithPrizes } from "@/types/spin-wheel"
import wheelBorder from "@/assets/freebie/wheel-border.webp"
import logo from "@/assets/logo.webp"
import Image from "next/image"
import SpinWheelSkeleton from "../common/spin-wheel/SpinWheelSkeleton"
import { useMediaQuery } from "@/utils/useMediaQuery"
import PrizeModal from "../common/spin-wheel/PrizeModal"
import { Freebies } from "@/types/freebies"
import { freebiesFirebase } from "@/firebase/firebase-freebies"
import { toast } from "sonner"
import { Timestamp } from "firebase/firestore"
import dayjs from "dayjs"
import { Gift } from "react-feather"

interface RedeemFreebieProps {
  orderId: string
  freebieId: string
}

const RedeemFreebie = ({ orderId, freebieId }: RedeemFreebieProps) => {
  const isMobile = !useMediaQuery("(min-width: 768px)")
  const size = isMobile ? 280 : 400
  const [isLoading, setIsLoading] = useState(true)
  const [wheelTemplate, setWheelTemplate] = useState<WheelGroupWithPrizes>()
  const [freebie, setFreebie] = useState<Freebies | null>(null)
  const [prize, setPrize] = useState<Prize | null>(null)

  const redeemed = freebie?.result ?? null
  const isRedeemed = Boolean(redeemed)
  const redeemedDate = redeemed?.date
    ? dayjs(redeemed.date.toDate()).format("MMM D, YYYY h:mm A")
    : null

  useEffect(() => {
    const fetchPrizes = async () => {
      try {
        setIsLoading(true)

        const resFreebie = await freebiesFirebase.getFreebieById(
          orderId,
          freebieId
        )
        if (resFreebie?.wheelGroupId) {
          const res = await getPublicWheelGroupPrizes(resFreebie.wheelGroupId)
          if (res) {
            setFreebie(resFreebie)
            setWheelTemplate(res)
          }
        }
      } catch (error) {
        console.error("Error fetching wheel group prizes:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPrizes()
  }, [])

  // Saves the prize as the final result. Returns true on success.
  const claimPrize = async (wonPrize: Prize) => {
    if (!freebie?.id) return false

    const result = {
      prizeId: wonPrize.id,
      name: wonPrize.name,
      image: wonPrize.image,
      date: Timestamp.now(),
    }

    const res = await freebiesFirebase.updateFreebie(orderId, {
      id: freebie.id,
      spinRemaining: 0,
      result,
    })

    if (!res) {
      toast.error("Failed to claim prize.", { toasterId: "bottom-right" })
      return false
    }

    toast.success("Congratulations! You've claimed your prize!", {
      toasterId: "bottom-right",
    })
    setFreebie({
      ...freebie,
      spinRemaining: 0,
      result: res.find((f) => f.id === freebie.id)?.result ?? result,
    })
    return true
  }

  // "Claim reward" button in the modal
  const onClaimAction = async () => {
    if (!prize) return
    const ok = await claimPrize(prize)
    if (ok) setPrize(null)
  }

  const onSpinEnd = async (wonPrize: Prize) => {
    if (freebie?.id && freebie.spinRemaining) {
      const remaining = freebie.spinRemaining - 1

      if (remaining === 0) {
        // Last spin: claim automatically
        await claimPrize(wonPrize)
      } else {
        setFreebie({ ...freebie, spinRemaining: remaining })
        await freebiesFirebase.updateFreebie(orderId, {
          id: freebie.id,
          spinRemaining: remaining,
        })
      }
    }

    setPrize(wonPrize)
  }

  const title = isRedeemed ? "YOU WON A FREEBIE!" : "SPIN & WIN!"
  const subtitle = isRedeemed
    ? "CONGRATULATIONS!"
    : "Try your luck • Win freebies"
  const footer = isRedeemed
    ? "You've earned a special freebie with your order."
    : "Spin the wheel to redeem your reward"

  return (
    <>
      <PrizeModal
        open={!!prize}
        prize={prize}
        onCloseAction={() => setPrize(null)}
        onClaimAction={onClaimAction}
        isFullyClaimed={Boolean(freebie?.spinRemaining === 0)}
      />
      <div className="flex flex-col items-center justify-center gap-4 px-2 pb-8 pt-10 w-full lg:w-1/2">
        <Image
          src={logo}
          alt="Orange Treads Iloilo"
          priority
          className="h-24 w-24 rounded-full drop-shadow-[0_0_18px_rgba(255,110,20,0.7)] md:h-28 md:w-28"
        />
        <h1
          className="pointer-events-none text-balance px-4
          bg-linear-to-b from-yellow-200 to-orange-500 bg-clip-text text-center
          text-[clamp(1.75rem,8vw,2.5rem)] font-extrabold italic leading-tight text-transparent
          drop-shadow-[0_0_14px_rgba(255,110,20,0.8)] md:text-[clamp(2rem,3.2vw,3.25rem)]"
        >
          {title}
        </h1>

        <div className="relative flex items-center justify-center p-4 lg:p-8">
          {isLoading ? (
            <SpinWheelSkeleton size={size} segments={8} />
          ) : isRedeemed && redeemed ? (
            /* Redeemed result (wheel is hidden) */
            <div className="rounded-[28px] bg-linear-to-br from-blue-500 via-orange-500 to-orange-400 p-0.5 shadow-[0_0_50px_rgba(255,110,20,0.45),0_0_90px_rgba(40,140,255,0.2)]">
              <div
                className="flex w-[min(80vw,22rem)] flex-col items-center gap-3 rounded-[26px] px-6 py-7 text-center"
                style={{
                  backgroundColor: "#060912",
                  backgroundImage:
                    "radial-gradient(120% 55% at 50% 0%, rgba(255,110,20,0.38), transparent 65%)",
                }}
              >
                <div className="grid h-44 w-44 place-items-center overflow-hidden rounded-2xl bg-white shadow-[0_0_35px_rgba(255,140,30,0.6)] ring-2 ring-orange-400">
                  {redeemed.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={redeemed.image}
                      alt={redeemed.name}
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <Gift size={64} className="text-orange-500" />
                  )}
                </div>

                <p className="text-2xl font-bold text-white drop-shadow-[0_0_10px_rgba(255,110,20,0.5)]">
                  {redeemed.name}
                </p>
                {redeemedDate && (
                  <p className="text-sm text-gray-400">
                    Spun on {redeemedDate}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              <SpinWheel
                size={size}
                prizes={wheelTemplate?.prizes ?? []}
                className="p-0!"
                showBorder={false}
                onSpinEnd={onSpinEnd}
                disabled={!freebie?.spinRemaining}
                remainingSpins={freebie?.spinRemaining ?? 0}
              />
              <Image
                src={wheelBorder}
                alt="Wheel Border"
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
                style={{ width: size * 1.35, height: size * 1.35 }}
              />
            </>
          )}
        </div>

        <div>
          {/* Subtitle */}
          <p
            className="pointer-events-none text-balance px-4
          text-center text-[clamp(0.8rem,3.4vw,1rem)] font-bold uppercase tracking-wider text-white
          drop-shadow-[0_0_10px_rgba(60,150,255,0.9)] md:text-[clamp(0.9rem,1.3vw,1.25rem)]"
          >
            {subtitle}
          </p>
          {/* Footer */}
          <p
            className="pointer-events-none mt-1 px-4 text-balance
          text-center text-[clamp(0.75rem,3.2vw,0.95rem)] font-medium text-orange-100
          drop-shadow-[0_0_8px_rgba(255,110,20,0.8)] md:text-[clamp(0.85rem,1.1vw,1.05rem)]"
          >
            {footer}
          </p>
        </div>
      </div>
    </>
  )
}

export default RedeemFreebie
