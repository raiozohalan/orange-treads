import { FormAction } from "@/types/common"
import { Freebies, FreebiesPayload } from "@/types/freebies"
import { AppState } from "../app-store"
import { StateCreator } from "zustand"

type FreebiesForm = FreebiesPayload & { type: FormAction }

export interface FreebiesSlice {
  freebie: FreebiesForm | null
  setFreebie: (freebie: FreebiesForm | null) => void
  freebiesHistory: Freebies[]
  setFreebiesHistory: (freebies: Freebies[]) => void
}

export const initialFreebiesSlice: FreebiesSlice = {
  freebie: null,
  setFreebie: () => {},
  freebiesHistory: [],
  setFreebiesHistory: () => {},
}

export const createFreebiesSlice: StateCreator<
  AppState,
  [["zustand/persist", unknown]],
  [],
  FreebiesSlice
> = (set): FreebiesSlice => ({
  freebie: null,
  setFreebie: (freebie) => set({ freebie }),
  freebiesHistory: [],
  setFreebiesHistory: (freebies) =>
    set({
      freebiesHistory: freebies,
    }),
})
