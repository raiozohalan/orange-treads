"use client"

import { serverTimestamp } from "firebase/firestore"
import firebaseFunctions from "./firebase-functions"
import { Order, OrderWithAuditFields } from "@/types/orders"

export const ORDERS_COLLECTION = "orders_table"

/**
 * Fetch all orders.
 */
const getOrders = async (): Promise<OrderWithAuditFields[] | null> => {
  const data = await firebaseFunctions.getItems(ORDERS_COLLECTION)

  if (!data || Object.keys(data).length === 0) {
    return null
  }

  return data as OrderWithAuditFields[]
}

/**
 * Fetch a single order by its Firestore document ID.
 * @param itemId - ID of the order document in the orders collection
 */
const getOrderById = async (itemId: string): Promise<Order | null> => {
  const items = await firebaseFunctions.getItem(ORDERS_COLLECTION, itemId)
  if (!items || Object.keys(items).length === 0) return null

  return { id: itemId, ...items } as Order
}

// ---------------------------------------------------------------------------
// Orders: add / update / delete
// ---------------------------------------------------------------------------

/**
 * Create a new order.
 * Returns the new order document ID, or null if creation failed.
 */
const addNewOrder = async (
  order: Order
): Promise<Pick<
  OrderWithAuditFields,
  "id" | "dateCreated" | "dateUpdated"
> | null> => {
  const dates = {
    dateCreated: serverTimestamp(),
    dateUpdated: serverTimestamp(),
  }
  const newId = await firebaseFunctions.addItem(ORDERS_COLLECTION, {
    ...order,
    ...dates,
  })

  if (newId) {
    const res = await firebaseFunctions.getItem(ORDERS_COLLECTION, newId)
    return {
      id: newId,
      dateCreated: res.dateCreated,
      dateUpdated: res.dateUpdated,
    }
  }

  return null
}

/**
 * Update an existing order by ID.
 * Accepts a complete order payload and updates the record in Firestore.
 * Note: updateItem/deleteItem resolve to void on success (from updateDoc/
 * deleteDoc) and throw on failure, so success is determined via try/catch
 * rather than the resolved value.
 */
const updateOrder = async (
  orderId: string,
  order: Order
): Promise<Order | null> => {
  try {
    const updateRes = await firebaseFunctions.updateItem(
      ORDERS_COLLECTION,
      orderId,
      {
        ...order,
        dateUpdated: serverTimestamp(),
      }
    )
    if (updateRes) {
      const res = await getOrderById(orderId)
      return res ?? null
    }

    return null
  } catch (e) {
    console.error("Error updating order: ", e)
    return null
  }
}

/**
 * Delete an order by ID.
 * This deletes the order document itself; no related records are removed.
 */
const deleteOrder = async (orderId: string): Promise<boolean> => {
  try {
    await firebaseFunctions.deleteItem(ORDERS_COLLECTION, orderId)
    return true
  } catch (e) {
    console.error("Error deleting order: ", e)
    return false
  }
}

export const ordersFirebase = {
  getOrders,
  getOrderById,
  addNewOrder,
  updateOrder,
  deleteOrder,
}
