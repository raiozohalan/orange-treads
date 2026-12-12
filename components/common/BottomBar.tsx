"use client"

import classNames from "@/utils/classNames"
import { usePathname } from "next/dist/client/components/navigation"
import { BarChart2, LifeBuoy, Menu, ShoppingBag, Table } from "react-feather"
import { getClientAuth } from "@/firebase/init"
import { ReactNode } from "react"
import { useScreenSize } from "@/utils/useScreenSize"
import { useAppStore } from "@/providers/app-store-provider"
import Link from "next/link"

const Icon_Size = 24
const SIDEBAR_LINKS: {
  name: string
  path: string
  icon: ReactNode
}[] = [
  {
    name: "Dashboard",
    path: "/admin/dashboard",
    icon: <BarChart2 size={Icon_Size} />,
  },
  {
    name: "Products  ",
    path: "/admin/products",
    icon: <ShoppingBag size={Icon_Size} />,
  },
  {
    name: "Orders",
    path: "/admin/orders",
    icon: <Table size={Icon_Size} />,
  },
  {
    name: "Spin Wheel",
    path: "/admin/spin-wheel",
    icon: <LifeBuoy size={Icon_Size} />,
  },
]

const auth = getClientAuth()

const BottomBar = () => {
  const pathname = usePathname()
  const { isDesktop } = useScreenSize()
  const showSidebar = useAppStore((state) => state.settings.showSidebar)
  const setSettings = useAppStore((state) => state.setSettings)

  const showMenu = () => {
    setSettings({ showSidebar: true })
  }

  if (isDesktop) return null

  return (
    <nav
      className={classNames(
        "absolute bg-gray-800 left-0 bottom-0 flex-none flex justify-between",
        "w-full h-fit p-2"
      )}
    >
      {/* <div className="flex-none w-full flex gap-2 items-center justify-start pb-3 border-b border-gray-800">
        <img
          src={logo.src}
          alt="Orange Treads Logo"
          className="w-10 lg:w-12 h-10 lg:h-12"
        />
      </div> */}
      <div className="flex-1 flex items-center justify-between">
        <button
          className={classNames(
            "flex flex-col items-center gap-0.5 w-full py-1 rounded-md text-xs text-white",
            "hover:bg-blue-700/50 hover:text-white"
          )}
          onClick={showMenu}
        >
          <Menu size={Icon_Size} /> Menu
        </button>
        {SIDEBAR_LINKS.map((link) => (
          <Link
            href={link?.path}
            key={link?.path}
            className={classNames(
              "flex flex-col items-center gap-0.5 w-full pt-2 pb-1 rounded-md text-xs text-white",
              pathname === link?.path ? "bg-blue-700/30" : "bg-transparent",
              "hover:bg-blue-700/50 hover:text-white"
            )}
          >
            {link.icon} {link?.name}
          </Link>
        ))}
      </div>
    </nav>
  )
}

export default BottomBar
