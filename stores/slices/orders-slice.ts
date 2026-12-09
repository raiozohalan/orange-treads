import { FormAction } from "@/types/common"
import { Order, OrderWithAuditFields } from "@/types/orders"
import { StateCreator } from "zustand"
import { AppState } from "../app-store"

interface OrderForm extends OrderWithAuditFields {
  type: FormAction
}

export interface OrdersSlice {
  isFetchingOrders: boolean
  setFetchingOrders: (isLoading: boolean) => void
  orders: OrderWithAuditFields[]
  setOrders: (orders: OrderWithAuditFields[]) => void
  addNewOrder: (orders: OrderWithAuditFields) => void
  isFetchingCurrentOrder: boolean
  setIsFetchingCurrentOrder: (fethcing: boolean) => void
  currentOrder: OrderForm | null
  setCurrentOrder: (order: Partial<OrderForm> | null) => void
  updateOrder: (updatedOrder: Partial<Order>) => void
  deleteOrder: (orderId: string) => void
}

export const initialOrdersSlice: OrdersSlice = {
  isFetchingOrders: false,
  setFetchingOrders: () => {},
  orders: [],
  setOrders: () => {},
  addNewOrder: () => {},
  isFetchingCurrentOrder: false,
  setIsFetchingCurrentOrder: () => {},
  currentOrder: null,
  setCurrentOrder: () => {},
  updateOrder: () => {},
  deleteOrder: () => {},
}

export const createOrdersSlice: StateCreator<
  AppState,
  [["zustand/persist", unknown]],
  [],
  OrdersSlice
> = (set: any): OrdersSlice => ({
  isFetchingOrders: false,
  setFetchingOrders: (isLoading) => set({ isFetchingOrders: isLoading }),
  orders: [],
  setOrders: (orders) => set({ orders }),
  addNewOrder: (newOrder: OrderWithAuditFields) =>
    set((state: OrdersSlice) => ({ orders: [...state.orders, newOrder] })),
  isFetchingCurrentOrder: false,
  setIsFetchingCurrentOrder: (isFetchingCurrentOrder) =>
    set({ isFetchingCurrentOrder }),
  currentOrder: null,
  setCurrentOrder: (order) =>
    set((state: OrdersSlice) => ({
      currentOrder:
        order === null ? null : { ...state?.currentOrder, ...order },
    })),
  updateOrder: (updatedOrder) =>
    set((state: OrdersSlice) => ({
      orders: state.orders.map((order) =>
        order.id === updatedOrder.id ? { ...order, ...updatedOrder } : order
      ),
      currentOrder:
        updatedOrder.id === state.currentOrder?.id
          ? { ...state.currentOrder, ...updatedOrder }
          : state.currentOrder,
    })),
  deleteOrder: (orderId) =>
    set((state: OrdersSlice) => ({
      orders: state.orders.filter((order) => order.id !== orderId),
    })),
})
