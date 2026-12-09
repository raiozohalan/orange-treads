import { FormAction } from "@/types/common"
import { Product } from "@/types/products"
import { StateCreator } from "zustand"
import { AppState } from "../app-store"

type ProductForm = Product & {
  actionType: FormAction
}
export interface ProductsSlice {
  isFetchingProducts: boolean
  setFetchingProducts: (isFetching: boolean) => void
  products: Product[]
  setProducts: (products: Product[]) => void
  addProduct: (products: Product) => void
  currentProduct: ProductForm | null
  setCurrentProduct: (order: ProductForm | null) => void
  updateProduct: (updatedOrder: Partial<Product>) => void
  deleteProduct: (orderId: string) => void
}

export const initialOrdersSlice: ProductsSlice = {
  isFetchingProducts: false,
  setFetchingProducts: () => {},
  products: [],
  setProducts: () => {},
  addProduct: () => {},
  currentProduct: null,
  setCurrentProduct: () => {},
  updateProduct: () => {},
  deleteProduct: () => {},
}

export const createProductsSlice: StateCreator<
  AppState,
  [["zustand/persist", unknown]],
  [],
  ProductsSlice
> = (set: any): ProductsSlice => ({
  isFetchingProducts: false,
  setFetchingProducts: (isFetching: boolean) =>
    set({ isFetchingProducts: isFetching }),
  products: [],
  setProducts: (products) => set({ products }),
  addProduct: (product) =>
    set((state: ProductsSlice) => ({ products: [...state.products, product] })),
  currentProduct: null,
  setCurrentProduct: (order) => set({ currentProduct: order }),
  updateProduct: (updatedOrder) =>
    set((state: ProductsSlice) => ({
      products: state.products.map((order) =>
        order.id === updatedOrder.id ? { ...order, ...updatedOrder } : order
      ),
      currentProduct:
        updatedOrder.id === state.currentProduct?.id
          ? { ...state.currentProduct, ...updatedOrder }
          : state.currentProduct,
    })),
  deleteProduct: (orderId) =>
    set((state: ProductsSlice) => ({
      products: state.products.filter((order) => order.id !== orderId),
    })),
})
