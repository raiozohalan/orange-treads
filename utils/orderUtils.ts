import type { Order, OrderItems } from "@/types/orders"
import type { OrderTotals } from "@/components/orders/OrderForm/types"

export const INITIAL_CUSTOMER_DETAILS = {
  customerName: "",
  address: "",
  downPayment: 0,
  total: 0,
  balance: 0,
}

/** Balance = total minus down payment: paying more lowers it, never below 0. */
export const getUpdatedBalance = (
  order: Pick<Order, "total" | "downPayment">,
  downPayment: number
): number => {
  const total = order?.total ?? 0
  const balance = total - (downPayment || 0)

  // round to cents to avoid floating-point drift, and clamp overpayment
  return Math.max(0, Math.round(balance * 100) / 100)
}

export const calculateOrderTotals = (items: OrderItems[] = []): OrderTotals =>
  items.reduce<OrderTotals>(
    (acc, item) => ({
      total: acc.total + item.total,
      profit: acc.profit + item.profit,
      discount: acc.discount + item.discount,
    }),
    { total: 0, profit: 0, discount: 0 }
  )
