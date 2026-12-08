"use client"

import { Product } from "@/types/products"
import firebaseFunctions from "./firebase-functions"
import { buildSearchKeywords } from "./search"
import { buildFilterConstraints, RangeFilter } from "./filters"
import { where } from "firebase/firestore"

// Union-aware version of keyof: collects keys from every product variant
type AllKeys<T> = T extends unknown ? keyof T : never
type ProductKey = AllKeys<Product>

// Edit this list to change what's searchable
const PRODUCT_SEARCH_FIELDS = [
  "name",
  "supplierName",
] as const satisfies readonly ProductKey[]

const withSearchKeywords = (product: Product) => ({
  ...product,
  searchKeywords: buildSearchKeywords(product, PRODUCT_SEARCH_FIELDS),
})

const PRODUCTS_COLLECTION = "products_table"

/**
 * Fetch all products for the active team.
 * Returns null if there are none (or no active team is set yet).
 */
const getProducts = async (): Promise<Product[] | null> => {
  const data = await firebaseFunctions.getItemsByActiveTeam(PRODUCTS_COLLECTION)

  return data.length ? (data as Product[]) : null
}

/**
 * Fetch a single product by its Firestore document ID.
 * Returns null if it doesn't exist or belongs to a team you're not in.
 * @param productId - ID of the product document in the products collection
 */
const getItemsById = async (productId: string): Promise<Product | null> => {
  const item = await firebaseFunctions.getTeamItem(
    PRODUCTS_COLLECTION,
    productId
  )

  return item ? (item as Product) : null
}

// ---------------------------------------------------------------------------
// Products: add / update / delete
// ---------------------------------------------------------------------------

/**
 * Create a new product for the active team.
 * Stamps teamId, dateCreated and dateUpdated.
 * Returns the new product document ID, or null if creation failed.
 */
const addNewProduct = async (product: Product): Promise<string | null> => {
  const newId = await firebaseFunctions.addTeamItem(
    PRODUCTS_COLLECTION,
    withSearchKeywords(product)
  )
  return newId ?? null
}

/**
 * Update an existing product by ID.
 * Accepts a complete product payload. teamId and dateCreated are never
 * overwritten; dateUpdated is refreshed.
 * Returns true on success, false on failure.
 */
const updateProduct = async (
  productId: string,
  product: Product
): Promise<boolean> =>
  firebaseFunctions.updateTeamItem(
    PRODUCTS_COLLECTION,
    productId,
    withSearchKeywords(product)
  )

/**
 * Delete a product by ID.
 * This deletes the product document itself; no related records are removed.
 */
const deleteProduct = async (productId: string): Promise<boolean> =>
  firebaseFunctions.deleteTeamItem(PRODUCTS_COLLECTION, productId)

export type SearchProductsOptions = {
  limitTo?: number
  filters?: Partial<Record<ProductKey, any> & RangeFilter>
}

/**
 * Search the active team's products.
 * The teamId constraint is required so the security rules can verify the query.
 * Combined with keyword search and filters, Firestore may ask for a composite
 * index; the error message includes a link to create it.
 */
const searchProducts = async (
  term: string,
  { limitTo = 20, filters }: SearchProductsOptions = {}
): Promise<Product[]> => {
  const teamId = firebaseFunctions.getActiveTeamId()
  if (!teamId) return []

  const data = await firebaseFunctions.searchItems(PRODUCTS_COLLECTION, term, {
    limitTo,
    constraints: [
      where("teamId", "==", teamId),
      ...buildFilterConstraints(filters),
    ],
  })
  return data as Product[]
}

/**
 * Rebuild searchKeywords for the active team's products.
 */
const backfillSearchKeywords = async (): Promise<number> => {
  const products = (await getProducts()) ?? []
  await Promise.all(
    products.map((p: any) =>
      firebaseFunctions.updateItem(PRODUCTS_COLLECTION, p.id, {
        searchKeywords: buildSearchKeywords(p, PRODUCT_SEARCH_FIELDS),
      })
    )
  )
  return products.length
}

const productsFirebase = {
  getProducts,
  getItemsById,
  addNewProduct,
  updateProduct,
  deleteProduct,
  backfillSearchKeywords,
  searchProducts,
}

export default productsFirebase
