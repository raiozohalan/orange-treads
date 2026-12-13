"use client"

import "@/app/globals.css"
import BottomBar from "@/components/common/BottomBar"
import Sidebar from "@/components/common/Sidebar"
import { useAppStore } from "@/providers/app-store-provider"
import AuthProvider from "@/providers/auth-provider"
import { useScreenSize } from "@/utils/useScreenSize"
import { useEffect } from "react"

function TemplateLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { isMobile } = useScreenSize()
  const setSettings = useAppStore((state) => state.setSettings)

  useEffect(() => {
    setSettings({ showSidebar: isMobile ? false : true })
  }, [isMobile])

  return (
    <AuthProvider>
      <div className="relative flex-1 flex flex-col justify-start items-center lg:items-start lg:flex-row min-h-screen">
        <div className="flex-none">
          <Sidebar />
        </div>
        <div className="flex-1 flex flex-col w-full h-[calc(100dvh-70px)] lg:h-screen max-h-[calc(100dvh-70px)] lg:max-h-screen bg-[#121213] overflow-hidden">
          {children}
        </div>
        <BottomBar />
      </div>
    </AuthProvider>
  )
}

export default TemplateLayout
