import { FormAction } from "@/types/common"
import { OrderPayment } from "@/types/orders"

type PaymentForm = OrderPayment & { type: FormAction; orderId: string }

export interface OrderPaymentsSlice {
  payment: PaymentForm | null
  setPayment: (payment: Partial<PaymentForm> | null) => void
}

export const initialOrderPaymentsSlice: OrderPaymentsSlice = {
  payment: null,
  setPayment: () => {},
}

export const createOrderPaymentsSlice = (set: any): OrderPaymentsSlice => ({
  payment: null,
  setPayment: (payment) => set({ payment }),
})
