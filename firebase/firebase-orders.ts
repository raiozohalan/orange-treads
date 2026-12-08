"use client"

import firebaseFunctions from "./firebase-functions"
import { Order, OrderWithAuditFields } from "@/types/orders"

export const ORDERS_COLLECTION = "orders_table"

/**
 * Fetch all orders for the active team.
 * Returns null if there are none (or no active team is set yet).
 */
const getOrders = async (): Promise<OrderWithAuditFields[] | null> => {
  const data = await firebaseFunctions.getItemsByActiveTeam(ORDERS_COLLECTION)

  return data.length ? (data as OrderWithAuditFields[]) : null
}

/**
 * Fetch a single order by its Firestore document ID.
 * Uses plain getItem on purpose: the public spin page reads a single order
 * without being signed in. Security rules enforce team access for signed-in users.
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
 * Stamps teamId (the order's own teamId if set, otherwise the active team)
 * plus dateCreated/dateUpdated.
 * Returns the new order's ID and dates, or null if creation failed.
 */
const addNewOrder = async (
  order: Order
): Promise<Pick<
  OrderWithAuditFields,
  "id" | "dateCreated" | "dateUpdated"
> | null> => {
  const newId = await firebaseFunctions.addTeamItem(
    ORDERS_COLLECTION,
    order,
    order.teamId || undefined
  )

  if (!newId) return null

  const res = await firebaseFunctions.getItem(ORDERS_COLLECTION, newId)
  return {
    id: newId,
    dateCreated: res.dateCreated,
    dateUpdated: res.dateUpdated,
  }
}

/**
 * Update an existing order by ID.
 * Accepts a complete order payload. teamId and dateCreated are never
 * overwritten; dateUpdated is refreshed.
 * Returns the updated order, or null if the update failed.
 */
const updateOrder = async (
  orderId: string,
  order: Order
): Promise<Order | null> => {
  const ok = await firebaseFunctions.updateTeamItem(
    ORDERS_COLLECTION,
    orderId,
    order
  )

  if (!ok) return null

  return getOrderById(orderId)
}

/**
 * Delete an order by ID.
 * This deletes the order document itself; no related records are removed.
 */
const deleteOrder = async (orderId: string): Promise<boolean> =>
  firebaseFunctions.deleteTeamItem(ORDERS_COLLECTION, orderId)

export const ordersFirebase = {
  getOrders,
  getOrderById,
  addNewOrder,
  updateOrder,
  deleteOrder,
}
