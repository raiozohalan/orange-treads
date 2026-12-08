"use client"

import { useEffect, useRef, useState } from "react"
import { Gift } from "react-feather"

export type PrizeModalPrize = {
  name: string
  image?: string
}

type PrizeModalProps = {
  open: boolean
  prize: PrizeModalPrize | null
  onCloseAction: () => void
  /** If provided, a "Claim" button is shown next to "Close". */
  onClaimAction?: () => void | Promise<void>
  claimLabel?: string
  claiming?: boolean
  isFullyClaimed?: boolean
}

const CONFETTI_COLORS = [
  "#ff6e14", // brand orange
  "#ffc83c", // gold
  "#3c96ff", // neon blue
  "#50c85a", // green
  "#eb3c32", // red
  "#ffffff",
]

type Piece = {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rot: number
  vr: number
  round: boolean
  delay: number
}

export default function PrizeModal({
  open,
  prize,
  onCloseAction,
  onClaimAction,
  claimLabel = "Claim freebie",
  isFullyClaimed,
}: PrizeModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [shown, setShown] = useState(false)
  const [claiming, setIsClaiming] = useState(false)

  // Open / close the native popover, with a small enter/exit transition.
  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (open) {
      if (!el.matches(":popover-open")) el.showPopover()
      const id = requestAnimationFrame(() => setShown(true))
      return () => cancelAnimationFrame(id)
    }

    setShown(false)
    const t = setTimeout(() => {
      if (el.matches(":popover-open")) el.hidePopover()
    }, 200)
    return () => clearTimeout(t)
  }, [open])

  // popover="manual" has no built-in Esc handling.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseAction()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onCloseAction])

  // Confetti burst (canvas, no dependencies).
  useEffect(() => {
    if (!open) return
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const pieces: Piece[] = []
    const spawn = (
      n: number,
      ox: number,
      oy: number,
      angleDeg: number,
      spreadDeg: number,
      minSpeed: number,
      maxSpeed: number
    ) => {
      for (let i = 0; i < n; i++) {
        const a =
          ((angleDeg + (Math.random() - 0.5) * spreadDeg) * Math.PI) / 180
        const speed = minSpeed + Math.random() * (maxSpeed - minSpeed)
        pieces.push({
          x: ox,
          y: oy,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          size: 6 + Math.random() * 7,
          color:
            CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.3,
          round: Math.random() < 0.3,
          delay: Math.random() * 250,
        })
      }
    }
    spawn(110, w / 2, h * 0.38, -90, 140, 7, 15) // center burst
    spawn(45, 0, h * 0.85, -60, 40, 12, 20) // left cannon
    spawn(45, w, h * 0.85, -120, 40, 12, 20) // right cannon

    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = now - start
      ctx.clearRect(0, 0, w, h)
      let alive = 0
      for (const p of pieces) {
        if (t < p.delay) {
          alive++
          continue
        }
        p.vx *= 0.992
        p.vy = p.vy * 0.992 + 0.28
        p.x += p.vx
        p.y += p.vy
        p.rot += p.vr
        if (p.y > h + 20) continue
        alive++

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.rot * 2)))) // flutter
        ctx.fillStyle = p.color
        if (p.round) {
          ctx.beginPath()
          ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        }
        ctx.restore()
      }
      if (alive > 0 && t < 7000) {
        raf = requestAnimationFrame(tick)
      } else {
        ctx.clearRect(0, 0, w, h)
      }
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ctx.clearRect(0, 0, w, h)
    }
  }, [open])

  const handleClaim = async () => {
    if (!onClaimAction) return
    setIsClaiming(true)
    try {
      await onClaimAction()
    } finally {
      setIsClaiming(false)
    }
  }

  return (
    <dialog
      ref={ref}
      popover="manual"
      aria-labelledby="prize-modal-title"
      className="flex items-center justify-center m-auto w-full overflow-visible bg-transparent p-0 text-gray-200 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      {/* Neon gradient border, like the logo ring */}
      <div
        className={`w-[calc(100%-3rem)] lg:w-[min(92vw,24rem)] rounded-[28px] bg-linear-to-br from-blue-500 via-orange-500 to-orange-400 p-0.5 shadow-[0_0_50px_rgba(255,110,20,0.45),0_0_90px_rgba(40,140,255,0.2)] transition duration-200 ${
          shown ? "scale-100 opacity-100" : "scale-90 opacity-0"
        }`}
      >
        <div
          className="relative max-h-[90dvh] overflow-y-auto overflow-x-hidden rounded-[26px] px-6 pb-6 pt-7 text-center"
          style={{
            backgroundColor: "#060912",
            backgroundImage:
              "radial-gradient(120% 55% at 50% 0%, rgba(255,110,20,0.38), transparent 65%), radial-gradient(90% 40% at 50% 100%, rgba(255,110,20,0.18), transparent 70%)",
          }}
        >
          {/* Faint circuit grid, same feel as the page background */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(rgba(80,140,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(80,140,255,0.12) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
              maskImage:
                "radial-gradient(closest-side, black 40%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(closest-side, black 40%, transparent 100%)",
            }}
          />

          <div className="relative">
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-orange-400">
              Congratulations!
            </p>
            <h2
              id="prize-modal-title"
              className="mt-1 bg-linear-to-b from-yellow-200 to-orange-500 bg-clip-text text-4xl font-extrabold italic leading-tight text-transparent drop-shadow-[0_0_14px_rgba(255,110,20,0.7)]"
            >
              You won!
            </h2>

            {/* Prize image with rotating light rays */}
            <div className="relative mx-auto mt-6 h-44 w-44">
              <div
                aria-hidden
                className="absolute -inset-10 animate-[spin_16s_linear_infinite]"
                style={{
                  backgroundImage:
                    "repeating-conic-gradient(from 0deg, rgba(255,150,40,0.45) 0deg 9deg, transparent 9deg 18deg)",
                  maskImage:
                    "radial-gradient(closest-side, black 35%, transparent 100%)",
                  WebkitMaskImage:
                    "radial-gradient(closest-side, black 35%, transparent 100%)",
                }}
              />
              <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-2xl bg-white shadow-[0_0_35px_rgba(255,140,30,0.6)] ring-2 ring-orange-400">
                {prize?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={prize.image}
                    alt={prize.name}
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <Gift size={64} className="text-orange-500" />
                )}
              </div>
            </div>

            <p className="mt-6 text-2xl font-bold text-white drop-shadow-[0_0_10px_rgba(255,110,20,0.5)]">
              {prize?.name}
            </p>

            {/* Actions */}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={onCloseAction}
                className="flex-1 rounded-xl border border-blue-400/40 bg-white/5 px-4 py-3 text-sm font-semibold text-gray-100 transition hover:border-blue-400/70 hover:bg-white/10"
              >
                {isFullyClaimed ? "Close" : "Try again"}
              </button>
              {!isFullyClaimed && onClaimAction && (
                <button
                  type="button"
                  onClick={handleClaim}
                  disabled={claiming}
                  className="flex-1 rounded-xl bg-linear-to-b from-orange-400 to-orange-600 px-4 py-3 text-sm font-bold text-white shadow-[0_0_22px_rgba(255,110,20,0.6)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {claiming ? "Saving…" : claimLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Confetti sits above everything, covers the whole screen, ignores clicks */}
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-10 h-full w-full"
      />
    </dialog>
  )
}
