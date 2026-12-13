"use client"

import { Button, TextField } from "@/components/common"
import SpinWheelGroupForm from "@/components/spin-wheel/forms/SpinWheelGroupForm"
import SpinWheelPrizeForm, {
  InitialPrize,
} from "@/components/spin-wheel/forms/SpinWheelPrizeForm"
import { getClientAuth } from "@/firebase/init"
import {
  addPrizeIdToWheelGroup,
  deleteWheelGroup,
  deleteWheelPrize,
  getWheelGroupWithPrizes,
  getWheelPrizes,
} from "@/firebase/firebase-spin-wheel"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useAppStore } from "@/providers/app-store-provider"
import debounce from "@/utils/debounce"
import {
  ChevronRight,
  Edit,
  Gift,
  LifeBuoy,
  List,
  Plus,
  Trash,
} from "react-feather"
import { WheelPrize } from "@/types/spin-wheel"
import ConfirmationModal from "@/components/common/ConfirmationModal"
import { toast } from "sonner"
import Menu from "@/components/common/Menu"
import SpineWheelPreview from "@/components/spin-wheel/SpineWheelPreview"
import PrizeCard, { CurrentPrize } from "@/components/spin-wheel/PrizeCard"
import PrizeCardSkeleton from "@/components/spin-wheel/PrizeCardSkeleton"
import { useScreenSize } from "@/utils/useScreenSize"
import { TabList } from "@/components/products/ShoeSizesTab"

const auth = getClientAuth()
type GroupAction = "add" | "update" | "delete"

const MOBILE_TABS = [
  { id: "prizes", label: "prizes", icon: <Gift size={20} /> },
  { id: "preview", label: "preview", icon: <LifeBuoy size={20} /> },
]

const Page = () => {
  const { isDesktop, isMobile } = useScreenSize()
  const groups = useAppStore((state) => state.groupsWithPrizes)
  const setGroup = useAppStore((state) => state.setGroupsWithPrizes)
  const currentGroup = useAppStore((state) => state.currentGroup)
  const setCurrentGroupPrizes = useAppStore(
    (state) => state.setCurrentGroupPrizes
  )
  const allPrizes = useAppStore((state) => state.prizes)
  const setAllPrizes = useAppStore((state) => state.setPrizes)
  const setCurrentGroup = useAppStore((state) => state.setCurrentGroup)
  const [currentPrize, setCurrentPrize] = useState<CurrentPrize | null>(null)
  const [groupAction, setGroupAction] = useState<GroupAction | null>(null)
  const [search, setSearch] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<string>(MOBILE_TABS[0].id)

  const getGroupAndPrizes = async () => {
    try {
      setIsLoading(true)
      const group = await getWheelGroupWithPrizes()
      setGroup(group)
      setCurrentGroup(group[0] || null)
    } catch (error) {
      console.error(error)
    } finally {
      setIsLoading(false)
    }
  }

  const getAllPrizes = async () => {
    const prizes = await getWheelPrizes()
    setAllPrizes(prizes)
  }

  useEffect(() => {
    if (!auth) {
      return
    }
    const fetchData = async () => {
      await Promise.all([getGroupAndPrizes(), getAllPrizes()])
    }
    fetchData()
  }, [])

  const handleDeletePrize = async () => {
    if (!currentPrize?.id) return

    try {
      await deleteWheelPrize(currentPrize?.id)
      // TODO: Update this to fetch current group and prizes instead of fetching all groups and prizes again
      await getGroupAndPrizes()
      await getAllPrizes()
      toast.success("Prize succesfully deleted", { toasterId: "bottom-right" })
    } catch (error) {
      console.error(error)
      toast.success("Failed to the prize", { toasterId: "bottom-right" })
    }
  }

  const handleDeleteGroup = async () => {
    if (!currentGroup?.id) return

    try {
      await deleteWheelGroup(currentGroup?.id)
      await getGroupAndPrizes()
      toast.success("Group succesfully deleted", { toasterId: "bottom-right" })
    } catch (error) {
      console.error(error)
      toast.success("Failed to the group", { toasterId: "bottom-right" })
    }
  }

  const handleAddPriceToGroup = useCallback(
    async (prize: WheelPrize) => {
      if (!currentGroup?.id)
        return toast.error("No current group selected", {
          toasterId: "bottom-right",
        })

      await addPrizeIdToWheelGroup(currentGroup.id, prize.id)
      setCurrentGroupPrizes([...currentGroup.prizes, prize])
    },
    [currentGroup]
  )

  const handleSearchPrizes = useMemo(
    () =>
      debounce((searchTerm: string, prizes: WheelPrize[]) => {
        const normalizedSearchTerm = searchTerm.toLowerCase()
        setSearch(normalizedSearchTerm)
      }, 300),
    []
  )

  const groupsMenuActions = useMemo(
    () =>
      groups.map((group) => ({
        label: group.name,
        onClick: () => setCurrentGroup(group),
      })),
    [groups, currentGroup]
  )

  const filteredPrizes = useMemo(() => {
    if (!search) return allPrizes
    return allPrizes.filter((prize) =>
      prize.name.toLowerCase().includes(search.toLowerCase())
    )
  }, [search, allPrizes])

  return (
    <>
      <ConfirmationModal
        id="delete-price"
        open={currentPrize?.type === "delete" && !!currentPrize?.id}
        title={`Delete ${currentPrize?.name}`}
        content={
          <>
            Are you sure you want to delete <b>{currentPrize?.name}</b> prize on{" "}
            {currentGroup?.name}
          </>
        }
        onSuccessAwait={handleDeletePrize}
        onCancel={() => setCurrentPrize(null)}
      />
      <ConfirmationModal
        id="delete-group"
        open={groupAction === "delete"}
        title={`Delete ${currentGroup?.name}`}
        content={
          <>
            Are you sure you want to delete <b>{currentGroup?.name}</b> group?
            All the prizes connected on this group will also deleted.
          </>
        }
        onSuccessAwait={handleDeleteGroup}
        onCancel={() => setGroupAction(null)}
      />
      <SpinWheelGroupForm
        open={!["delete", null].includes(groupAction)}
        data={groupAction === "update" ? currentGroup : null}
        onClose={() => {
          setGroupAction(null)
        }}
      />
      <SpinWheelPrizeForm
        open={currentPrize?.type === "upsert"}
        data={currentPrize}
        onClose={() => {
          setCurrentPrize(null)
        }}
      />
      <div className="w-full h-full lg:h-screen flex flex-col overflow-y-scroll px-0">
        <div className="flex items-center font-bold px-3 lg:px-6 pt-2 lg:pt-3 pb-2 lg:pb-1">
          <div className="flex-1 flex lg:items-center justify-between lg:justify-start leading-none text-gray-400">
            <div className="flex-none flex items-center justify-start gap-1 text-sm lg:text-2xl">
              <LifeBuoy size={24} className="flex-none" /> Spin Wheel{" "}
              <ChevronRight size={16} />
            </div>
            {groups?.length > 0 && (
              <Menu
                label={currentGroup?.name || "Groups"}
                className="border-none bg-transparent text-gray-400 text-sm lg:text-2xl hover:text-gray-300 focus:text-gray-300 capitalize"
                containerClassName="flex-1"
                position="bottom-left"
                items={groupsMenuActions}
              />
            )}
          </div>
          <div className="flex-none flex items-center justify-between gap-0.5 lg:gap-2">
            <Button
              variant="secondary"
              size="small"
              className="px-1 py-1.5 bg-transparent"
              onClick={() => setGroupAction("update")}
            >
              <Edit size={14} />
            </Button>
            <Button
              variant="secondary"
              size="small"
              className="px-1 py-1.5 bg-transparent"
              onClick={() => setGroupAction("delete")}
            >
              <Trash size={14} />
            </Button>
            {isDesktop && (
              <div className="inline-flex h-5 w-px bg-gray-800 my-auto" />
            )}
            <Button
              variant="secondary"
              size="small"
              className="text-sm p-1! lg:gap-1! lg:pr-2.5 aspect-square lg:aspect-auto capitalize! text-gray-300!"
              onClick={() => {
                setGroupAction("add")
              }}
            >
              <Plus className="w-4 h-4" /> {isDesktop && "Add Group"}
            </Button>
          </div>
        </div>
        <hr className="lg:mt-1 mb-4 lg:mb-7 border-gray-800" />
        {isMobile && (
          <div className="flex items-center justify-center mb-4">
            <TabList
              label="Order sections"
              baseId={MOBILE_TABS[0].id}
              tabs={MOBILE_TABS}
              selected={activeTab}
              onSelectAction={(id) => setActiveTab(id)}
              className="bg-gray-950!"
            />
          </div>
        )}
        <div className="flex-none flex flex-col lg:flex-row lg:items-start gap-10 min-h-0 pb-4 px-3 lg:px-6">
          {(isMobile && activeTab === MOBILE_TABS[0].id) || isDesktop ? (
            <div>
              <div className="flex-none flex items-center justify-between w-full gap-3 mb-4">
                <TextField
                  name="search-prizes"
                  placeholder="Search prizes..."
                  className="lg:w-60! h-8 py-1 text-sm leading-0 border!"
                  onChange={(e) =>
                    handleSearchPrizes(e.target.value, allPrizes)
                  }
                />
                <Button
                  variant="secondary"
                  size="medium"
                  className="flex-none text-sm gap-1! pr-3.5 capitalize! text-gray-300!"
                  onClick={() =>
                    setCurrentPrize({ ...InitialPrize, type: "upsert" })
                  }
                >
                  <Plus className="w-4 h-4" /> Create Prize
                </Button>
              </div>
              <div className="grid lg:grid-cols-2 gap-x-4 gap-y-3 w-full">
                {isLoading ? (
                  Array(4)
                    .fill(null)
                    .map((_, index) => <PrizeCardSkeleton key={index} />)
                ) : filteredPrizes?.length ? (
                  filteredPrizes.map((prize) => (
                    <PrizeCard
                      key={prize.id}
                      prize={prize}
                      onSelect={(prize) => handleAddPriceToGroup(prize)}
                      setCurrentPrize={setCurrentPrize}
                    />
                  ))
                ) : (
                  <div className="col-span-2 text-center text-gray-400">
                    No prizes found
                  </div>
                )}
              </div>
            </div>
          ) : null}
          {((isMobile && activeTab === MOBILE_TABS[1].id) || isDesktop) &&
            !!currentGroup?.id && (
              <SpineWheelPreview
                prizes={currentGroup.prizes}
                wheelSize={isDesktop ? 340 : 300}
              />
            )}
        </div>
      </div>
    </>
  )
}

export default Page
