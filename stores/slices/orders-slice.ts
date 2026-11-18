import { FormAction } from "@/types/common"
import {
  Order,
  OrderItems,
  OrderPayment,
  OrderWithAuditFields,
} from "@/types/orders"
import { Product } from "@/types/products"
import { FieldValue, Timestamp } from "firebase/firestore"

interface OrderForm extends OrderWithAuditFields {
  type: FormAction
}

type PaymentForm = OrderPayment & { type: FormAction; orderId: string }

export interface OrdersSlice {
  isFetchingOrders: boolean
  setFetchingOrders: (isLoading: boolean) => void
  orders: OrderWithAuditFields[]
  setOrders: (orders: OrderWithAuditFields[]) => void
  addNewOrder: (orders: OrderWithAuditFields) => void
  currentOrder: OrderForm | null
  setCurrentOrder: (order: Partial<OrderForm> | null) => void
  addOrderitem: (order: OrderItems) => void
  updateOrderitem: (order: Partial<OrderItems>) => void
  deleteOrderitem: (orderId: OrderItems) => void
  updateOrder: (updatedOrder: Partial<Order>) => void
  deleteOrder: (orderId: string) => void

  // Products
  isFetchingOrderProducts: boolean
  setFetchingOrderProducts: (isLoading: boolean) => void
  orderProducts: Product[]
  setOrderProducts: (orderProducts: Product[]) => void

  // Payments
  payment: PaymentForm | null
  setPayment: (payment: Partial<PaymentForm> | null) => void
}

export const initialOrdersSlice: OrdersSlice = {
  isFetchingOrders: false,
  setFetchingOrders: () => {},
  orders: [],
  setOrders: () => {},
  addNewOrder: () => {},
  currentOrder: null,
  setCurrentOrder: () => {},
  addOrderitem: () => {},
  updateOrderitem: () => {},
  deleteOrderitem: () => {},
  updateOrder: () => {},
  deleteOrder: () => {},
  isFetchingOrderProducts: false,
  setFetchingOrderProducts: () => {},
  orderProducts: [],
  setOrderProducts: () => {},
  payment: null,
  setPayment: () => {},
}

export const createOrdersSlice = (set: any): OrdersSlice => ({
  isFetchingOrders: false,
  setFetchingOrders: (isLoading) => set({ isFetchingOrders: isLoading }),
  orders: [],
  setOrders: (orders) => set({ orders }),
  addNewOrder: (newOrder: OrderWithAuditFields) =>
    set((state: OrdersSlice) => ({ orders: [...state.orders, newOrder] })),
  currentOrder: null,
  setCurrentOrder: (order) =>
    set((state: OrdersSlice) => ({
      currentOrder:
        order === null ? null : { ...state?.currentOrder, ...order },
    })),
  addOrderitem: (item) =>
    set((state: OrdersSlice) => ({
      currentOrder: {
        ...state?.currentOrder,
        orderItems: [...(state?.currentOrder?.orderItems || []), item],
        total: Number(state.currentOrder?.total || 0) + item.total,
        balance: Number(state.currentOrder?.balance || 0) + Number(item.total),
        profit: Number(state.currentOrder?.profit || 0) + item.profit,
      },
    })),
  updateOrderitem: (item) =>
    set((state: OrdersSlice) => {
      let defaultTotals = {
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

  isFetchingOrderProducts: false,
  setFetchingOrderProducts: (isLoading) =>
    set({ isFetchingOrderProducts: isLoading }),
  orderProducts: [],
  setOrderProducts: (orderProducts) => set({ orderProducts }),

  payment: null,
  setPayment: (payment) => set({ payment }),
})
