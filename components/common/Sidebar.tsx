"use client"

import classNames from "@/utils/classNames"
import Button from "./Button"
import { usePathname } from "next/dist/client/components/navigation"
import {
  BarChart2,
  ChevronsLeft,
  LifeBuoy,
  LogOut,
  ShoppingBag,
  Table,
} from "react-feather"
import logo from "@/assets/logo.webp"
import { getClientAuth } from "@/firebase/init"
import { ReactNode, useState } from "react"
import { useScreenSize } from "@/utils/useScreenSize"
import { useAppStore } from "@/providers/app-store-provider"
import Link from "next/link"
import ConfirmationModal from "./ConfirmationModal"
import { toast } from "sonner"
import { useAuthStore } from "@/stores/auth-store"

const Icon_Size = 20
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
    name: "Spin Wheel",
    path: "/admin/spin-wheel",
    icon: <LifeBuoy size={Icon_Size} />,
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
]

const auth = getClientAuth()

const MOBILE_OPEN_CLASSES =
  "max-md:absolute max-md:z-[100] max-md:before:absolute max-md:before:left-0 max-md:before:top-0 max-md:before:-z-[1] max-md:before:w-[135%] max-md:before:h-full max-md:before:content-[''] max-md:before:bg-background/50"

const Sidebar = () => {
  const pathname = usePathname()
  const { isMobile } = useScreenSize()
  const showSidebar = useAppStore((state) => state.settings.showSidebar)
  const setSettings = useAppStore((state) => state.setSettings)
  const resetStore = useAppStore((s) => s.resetStore)
  const resetAuth = useAuthStore((s) => s.reset)
  const [isLogout, setIsLogout] = useState(false)

  const handleLogout = async () => {
    try {
      await auth?.signOut()
      resetStore()
      resetAuth()
    } catch (error) {
      toast.error("Failed to logout", {
        toasterId: "bottom-right",
      })
    }
  }

  const handleClose = () => {
    setSettings({ showSidebar: false })
  }

  return (
    <>
      <ConfirmationModal
        id="delete-price"
        open={isLogout}
        title={`Logout`}
        content={<>Are you sure you want to logout</>}
        onSuccessAwait={handleLogout}
        onCancel={() => setIsLogout(false)}
      />
      <nav
        className={classNames(
          "bg-background left-0 top-0 flex-none flex flex-col justify-between items-stretch",
          "lg:sticky h-screen overflow-hidden transition-all duration-200 ease-in-out",
          showSidebar
            ? "max-md:w-3/4 lg:w-[248px] px-2 lg:px-4 py-2 lg:py-6"
            : "w-0",
          isMobile ? MOBILE_OPEN_CLASSES : ""
        )}
      >
        <div className="flex-none w-full flex gap-2 items-center justify-start pb-3 border-b border-gray-800">
          <img
            src={logo.src}
            alt="Orange Treads Logo"
            className="w-10 lg:w-12 h-10 lg:h-12"
          />
          <h2 className="font-bold">Orange Treads</h2>
        </div>
        <div className="flex-1 flex flex-col gap-1 pt-3">
          {SIDEBAR_LINKS.map((link) => (
            <Link
              href={link?.path}
              key={link?.path}
              className={classNames(
                "flex items-center gap-2.5 w-full px-4 py-2 rounded-md text-white",
                pathname === link?.path ? "bg-blue-700/30" : "bg-transparent",
                "hover:bg-blue-700/50 hover:text-white"
              )}
            >
              {link.icon} {link?.name}
            </Link>
          ))}
        </div>
        <div className="flex items-stretch justify-between gap-4">
          <Button
            size="large"
            className="flex-1 flex items-center justify-center gap-2 rounded-md text-white bg-blue-600 hover:bg-blue-500 hover:text-white"
            onClick={() => setIsLogout(true)}
          >
            <LogOut className="w-4 h-4" /> Logout
          </Button>

          <Button
            size="large"
            variant="secondary"
            className="flex-none flex items-center justify-center rounded-md"
            onClick={handleClose}
          >
            <ChevronsLeft className="w-4 h-4" />
          </Button>
        </div>
      </nav>
    </>
  )
}

export default Sidebar
