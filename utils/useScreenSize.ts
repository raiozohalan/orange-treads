"use client"

import { useMediaQuery } from "./useMediaQuery"

export type ScreenSize = "mobile" | "tablet" | "desktop"

export function useScreenSize() {
  const isMobile = useMediaQuery("(max-width: 767px)")
  const isTablet = useMediaQuery("(min-width: 768px) and (max-width: 1023px)")

  const size: ScreenSize = isMobile ? "mobile" : isTablet ? "tablet" : "desktop"

  return {
    size, // "mobile" | "tablet" | "desktop"
    isMobile, // boolean
    isTablet,
    isDesktop: size === "desktop",
  }
}
