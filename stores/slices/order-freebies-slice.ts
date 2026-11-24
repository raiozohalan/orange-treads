import { FormAction } from "@/types/common"
import { Freebies, FreebiesPayload } from "@/types/freebies"
import { OrdersSlice } from "./orders-slice"

type FreebiesForm = FreebiesPayload & { type: FormAction }

export interface OrderFreebiesSlice {
  freebie: FreebiesForm | null
  setFreebie: (freebie: Partial<FreebiesForm> | null) => void
  setFreebiesHistory: (freebies: Freebies[]) => void
}

export const initialOrderFreebiesSlice: OrderFreebiesSlice = {
  freebie: null,
  setFreebie: () => {},
  setFreebiesHistory: () => {},
}

export const createOrderFreebiesSlice = (set: any): OrderFreebiesSlice => ({
  freebie: null,
  setFreebie: (freebie) => set({ freebie }),
  setFreebiesHistory: (freebies) =>
    set((state: OrdersSlice) => ({
      currentOrder: {
        ...state.currentOrder,
        freebiesHistory: freebies,
      },
    })),
})
