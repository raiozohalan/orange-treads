import { FormAction } from "@/types/common"
import { Freebies, FreebiesPayload } from "@/types/freebies"
import { OrdersSlice } from "./orders-slice"

type FreebiesForm = FreebiesPayload & { type: FormAction }

export interface FreebiesSlice {
  freebie: FreebiesForm | null
  setFreebie: (freebie: Partial<FreebiesForm> | null) => void
  freebiesHistory: Freebies[]
  setFreebiesHistory: (freebies: Freebies[]) => void
}

export const initialFreebiesSlice: FreebiesSlice = {
  freebie: null,
  setFreebie: () => {},
  freebiesHistory: [],
  setFreebiesHistory: () => {},
}

export const createFreebiesSlice = (set: any): FreebiesSlice => ({
  freebie: null,
  setFreebie: (freebie) => set({ freebie }),
  freebiesHistory: [],
  setFreebiesHistory: (freebies) =>
    set({
      freebiesHistory: freebies,
    }),
})
  