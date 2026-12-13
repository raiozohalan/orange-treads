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
import { createFreebiesSlice, FreebiesSlice } from "./slices/freebies-slice"
import {
  AppSettingsSlice,
  createAppSettingsSlice,
} from "./slices/settings-slice"
export type SessionSlice = { resetStore: () => void }

export type AppState = SpinWheelSlice &
  OrdersSlice &
  OrderProductsSlice &
  OrderPaymentsSlice &
  FreebiesSlice &
  ProductsSlice &
  AppSettingsSlice &
  SessionSlice

export type AppStoreInit = Partial<AppState>

export const createAppStore = (init?: AppStoreInit) =>
  createStore<AppState>()(
    persist(
      (set, get, store) => {
        const defaults = {
          ...createSpinWheelSlice(set, get, store),
          ...createOrdersSlice(set, get, store),
          ...createOrderPaymentsSlice(set, get, store),
          ...createOrderProductsSlice(set, get, store),
          ...createFreebiesSlice(set, get, store),
          ...createProductsSlice(set, get, store),
          ...createAppSettingsSlice(set, get, store),
        }

        return {
          ...defaults,
          ...init, // after the defaults, so it actually overrides them
          resetStore: () => {
            set(defaults) // 1. reset memory (persist writes defaults)
            store.persist.clearStorage() // 2. then remove the storage key
          },
        }
      },
      { name: "orange-treads" }
    )
  )

export type AppStoreApi = ReturnType<typeof createAppStore>
