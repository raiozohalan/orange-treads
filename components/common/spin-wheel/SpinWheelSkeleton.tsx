"use client"

import classNames from "@/utils/classNames"
import { useEffect, useMemo, useState } from "react"

export interface SpinWheelSkeletonProps {
  size?: number
  segments?: number
  /** Delay between each slice changing color (a ripple travels clockwise) */
  intervalMs?: number
  /** Slowly rotate the whole wheel while loading */
  rotate?: boolean
  className?: string
}

const COLORS = [
  "#D85A30",
  "#378ADD",
  "#1D9E75",
  "#D4537E",
  "#EF9F27",
  "#7F77DD",
  "#639922",
  "#5DCAA5",
]

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    "Z",
  ].join(" ")
}

/** Random color that differs from every color in `avoid`. */
function pickColor(avoid: string[]) {
  const pool = COLORS.filter((c) => !avoid.includes(c))
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Deterministic (SSR-safe) starting colors with no equal neighbors, including wrap-around. */
function initialColors(count: number) {
  const colors = Array.from(
    { length: count },
    (_, i) => COLORS[i % COLORS.length]
  )
  if (count > 2) {
    const last = count - 1
    if (colors[last] === colors[0] || colors[last] === colors[last - 1]) {
      colors[last] =
        COLORS.find((c) => c !== colors[last - 1] && c !== colors[0]) ??
        colors[last]
    }
  }
  return colors
}

export default function SpinWheelSkeleton({
  size = 320,
  segments = 8,
  intervalMs = 180,
  rotate = false,
  className,
}: SpinWheelSkeletonProps) {
  const radius = size / 2
  const sweep = 360 / segments

  const paths = useMemo(
    () =>
      Array.from({ length: segments }, (_, i) =>
        describeSlice(radius, radius, radius - 3, i * sweep, (i + 1) * sweep)
      ),
    [segments, radius, sweep]
  )

  const [colors, setColors] = useState<string[]>(() => initialColors(segments))

  useEffect(() => {
    setColors(initialColors(segments))

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    if (reduceMotion) return

    let cursor = 0
    const id = window.setInterval(() => {
      const i = cursor
      cursor = (cursor + 1) % segments
      setColors((prev) => {
        if (prev.length !== segments) return prev
        const next = [...prev]
        // never match the slice itself or either neighbor, so it always visibly changes
        next[i] = pickColor([
          prev[i],
          prev[(i - 1 + segments) % segments],
          prev[(i + 1) % segments],
        ])
        return next
      })
    }, intervalMs)

    return () => window.clearInterval(id)
  }, [segments, intervalMs])

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading spin wheel"
      className={classNames(
        "flex flex-col items-center gap-4 w-fit h-fit p-2",
        className
      )}
    >
      <div className="relative" style={{ width: size, height: size }}>

        {/* wheel placeholder */}
        <div className="h-full w-full rounded-full bg-neutral-700 motion-safe:animate-pulse" />

        {/* faint slice dividers */}
        <svg
          className="pointer-events-none absolute inset-0 motion-safe:animate-spin [animation-duration:3s]!"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
        >
          {Array.from({ length: segments }).map((_, i) => {
            const angle = ((i * 360) / segments - 90) * (Math.PI / 180)
            return (
              <line
                key={i}
                x1={radius}
                y1={radius}
                x2={radius + (radius - 3) * Math.cos(angle)}
                y2={radius + (radius - 3) * Math.sin(angle)}
                stroke="rgba(255,255,255,0.12)"
                strokeWidth={1.5}
              />
            )
          })}
        </svg>

        {/* center button placeholder */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="aspect-square rounded-full border-2 border-solid border-neutral-500 bg-neutral-600"
            style={{ width: size * 0.2, height: size * 0.2 }}
          />
        </div>
      </div>

      <span className="sr-only">Loading…</span>
    </div>
  )
}
