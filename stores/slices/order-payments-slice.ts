import { FormAction } from "@/types/common"
import { OrderPayment } from "@/types/orders"
import { AppState } from "../app-store"
import { StateCreator } from "zustand"

type PaymentForm = OrderPayment & { type: FormAction; orderId: string }

export interface OrderPaymentsSlice {
  payment: PaymentForm | null
  setPayment: (payment: PaymentForm | null) => void
}

export const initialOrderPaymentsSlice: OrderPaymentsSlice = {
  payment: null,
  setPayment: () => {},
}

export const createOrderPaymentsSlice: StateCreator<
  AppState,
  [["zustand/persist", unknown]],
  [],
  OrderPaymentsSlice
> = (set): OrderPaymentsSlice => ({
  payment: null,
  setPayment: (payment) => set({ payment }),
})
