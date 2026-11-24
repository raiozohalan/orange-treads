import { createStore } from "zustand/vanilla"
import {
  createSpinWheelSlice,
  type SpinWheelSlice,
} from "./slices/spin-wheel-slice"
import { persist } from "zustand/middleware"
import { createOrdersSlice, type OrdersSlice } from "./slices/orders-slice"
import {
  createProductsSlice,
  type ProductsSlice,
} from "./slices/products-slice"
import {
  createOrderPaymentsSlice,
  OrderPaymentsSlice,
} from "./slices/order-payments-slice"
import {
  createOrderProductsSlice,
  OrderProductsSlice,
} from "./slices/order-products-slice"
import {
  createOrderFreebiesSlice,
  OrderFreebiesSlice,
} from "./slices/order-freebies-slice"

export type AppState = SpinWheelSlice &
  OrdersSlice &
  OrderProductsSlice &
  OrderPaymentsSlice &
  OrderFreebiesSlice &
  ProductsSlice
export type AppStoreInit = Partial<AppState>

// factory, not a module-level singleton — this is what makes it request-safe
export const createAppStore = (init?: AppStoreInit) =>
  createStore<AppState>()(
    persist(
      (set) => ({
        ...init,
        ...createSpinWheelSlice(set),
        ...createOrdersSlice(set),
        ...createOrderPaymentsSlice(set),
        ...createOrderProductsSlice(set),
        ...createOrderFreebiesSlice(set),
        ...createProductsSlice(set),
      }),
      { name: "orange-treads" }
    )
  )

export type AppStoreApi = ReturnType<typeof createAppStore>
