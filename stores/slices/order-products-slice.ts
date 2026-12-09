import { OrderItems } from "@/types/orders"
import { Product } from "@/types/products"
import { OrdersSlice } from "./orders-slice"
import { AppState } from "../app-store"
import { StateCreator } from "zustand"

export interface OrderProductsSlice {
  isFetchingOrderProducts: boolean
  setFetchingOrderProducts: (isLoading: boolean) => void
  orderProducts: Product[]
  setOrderProducts: (orderProducts: Product[]) => void

  // Order Items
  addOrderitem: (order: OrderItems) => void
  updateOrderitem: (order: Partial<OrderItems>) => void
  deleteOrderitem: (orderId: OrderItems) => void
}

export const initialOrderProductsSlice: OrderProductsSlice = {
  isFetchingOrderProducts: false,
  setFetchingOrderProducts: () => {},
  orderProducts: [],
  setOrderProducts: () => {},

  // Order Items
  addOrderitem: () => {},
  updateOrderitem: () => {},
  deleteOrderitem: () => {},
}

export const createOrderProductsSlice: StateCreator<
  AppState,
  [["zustand/persist", unknown]],
  [],
  OrderProductsSlice
> = (set: any): OrderProductsSlice => ({
  isFetchingOrderProducts: false,
  setFetchingOrderProducts: (isLoading) =>
    set({ isFetchingOrderProducts: isLoading }),
  orderProducts: [],
  setOrderProducts: (orderProducts) => set({ orderProducts }),

  // Order Items
  addOrderitem: (item) =>
    set((state: OrdersSlice) => ({
      currentOrder: {
        ...state?.currentOrder,
        orderItems: [...(state?.currentOrder?.orderItems || []), item],
        total: Number(state.currentOrder?.total || 0) + item.total,
        balance:
          Number(state.currentOrder?.balance || 0) +
          Number(item.total) -
          Number(state.currentOrder?.downPayment || 0),
        profit: Number(state.currentOrder?.profit || 0) + item.profit,
      },
    })),
  updateOrderitem: (item) =>
    set((state: OrdersSlice) => {
      const defaultTotals = {
        total: state.currentOrder?.total || 0,
        profit: state.currentOrder?.profit || 0,
        discount: state.currentOrder?.discount || 0,
      }
      const orderItems = state?.currentOrder?.orderItems?.map((d) => {
        if (d.id === item.id) {
          defaultTotals.total += (item?.total || 0) - d.total
          defaultTotals.profit += (item?.profit || 0) - d.profit
          defaultTotals.discount += (item?.discount || 0) - d.discount
          return { ...d, ...item }
        }
        return d
      })
      return {
        currentOrder: {
          ...state?.currentOrder,
          orderItems,
          ...defaultTotals,
        },
      }
    }),
  deleteOrderitem: (order) =>
    set((state: OrdersSlice) => ({
      currentOrder: {
        ...state?.currentOrder,
        balance: Number(state?.currentOrder?.balance) - order?.total,
        total: Number(state?.currentOrder?.total) - order?.total,
        discount: Number(state?.currentOrder?.discount) - order?.discount,
        orderItems: state?.currentOrder?.orderItems?.filter(
          (d) => d.id !== order.id
        ),
      },
    })),
})
