import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  runTransaction,
  Timestamp,
  where,
} from "firebase/firestore"

import { Freebies, FreebiesPayload, FreebiesResult } from "@/types/freebies"

import { ORDERS_COLLECTION } from "./firebase-orders"
import firebaseFunctions from "./firebase-functions"

const FREEBIES_HISTORY_COLLECTION = "freebies_history"

type NewFreebie = Omit<FreebiesPayload, "id" | "type">

export type UpdateFreebieInput = { id: string } & Partial<
  Pick<Freebies, "wheelGroupId" | "spinCount" | "spinRemaining" | "result">
>

// Each history document belongs to an order.
type FreebieHistoryRecord = Freebies & {
  orderId: string
}

type FreebiesHistoryResult = FreebieHistoryRecord[] | null

const getOrderRef = (orderId: string) => {
  if (!firebaseFunctions.db) return null

  return doc(firebaseFunctions.db, ORDERS_COLLECTION, orderId)
}

const getHistoryRef = (freebieId: string) => {
  if (!firebaseFunctions.db) return null

  return doc(firebaseFunctions.db, FREEBIES_HISTORY_COLLECTION, freebieId)
}

/**
 * Get a single freebie history item by ID.
 */
const getFreebieById = async (
  orderId: string,
  freebieId: string
): Promise<FreebieHistoryRecord | null> => {
  if (!firebaseFunctions.db) return null

  const historyRef = getHistoryRef(freebieId)

  if (!historyRef) return null

  const snap = await getDoc(historyRef)

  if (!snap.exists()) return null

  const freebie = snap.data() as FreebieHistoryRecord

  if (freebie.orderId !== orderId) {
    return null
  }

  return {
    ...freebie,
    id: snap.id,
  }
}

/**
 * Get all freebie history records by order ID.
 */
const getFreebieHistory = async (
  orderId: string
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  const historyRef = collection(
    firebaseFunctions.db,
    FREEBIES_HISTORY_COLLECTION
  )

  const q = query(
    historyRef,
    where("orderId", "==", orderId),
    orderBy("dateCreated", "desc")
  )

  const snapshot = await getDocs(q)

  return snapshot.docs.map((item) => ({
    ...item.data(),
    id: item.id,
  })) as FreebieHistoryRecord[]
}

/**
 * Add a new freebie history document.
 */
const addFreebie = async (
  orderId: string,
  freebie: NewFreebie
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  const db = firebaseFunctions.db
  const orderRef = getOrderRef(orderId)

  if (!orderRef) return null

  // Generate an automatic Firestore document ID.
  const historyRef = doc(collection(db, FREEBIES_HISTORY_COLLECTION))

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(orderRef)

    if (!snap.exists()) {
      throw new Error("Order not found")
    }

    const now = Timestamp.now()

    const newFreebie: FreebieHistoryRecord = {
      ...freebie,
      id: historyRef.id,
      orderId,
      // Always inherit the order's team so the two can never disagree
      teamId: snap.data().teamId,
      result: null,
      dateCreated: now,
      dateUpdated: now,
    }

    tx.set(historyRef, newFreebie)
  })

  return getFreebieHistory(orderId)
}

/**
 * Update an existing freebie history document.
 */
const updateFreebie = async (
  orderId: string,
  freebie: UpdateFreebieInput
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  const db = firebaseFunctions.db
  const historyRef = getHistoryRef(freebie.id)

  if (!historyRef) return null

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(historyRef)

    if (!snap.exists()) {
      throw new Error("Freebie not found")
    }

    const existing = snap.data() as FreebieHistoryRecord

    if (existing.orderId !== orderId) {
      throw new Error("Freebie does not belong to this order")
    }

    const { id, ...updates } = freebie

    tx.update(historyRef, {
      ...updates,
      dateUpdated: Timestamp.now(),
    })
  })

  return getFreebieHistory(orderId)
}

/**
 * Update the result of a freebie.
 */
const updateFreebieResult = async (
  orderId: string,
  freebieId: string,
  result: FreebiesResult
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  const db = firebaseFunctions.db
  const historyRef = getHistoryRef(freebieId)

  if (!historyRef) return null

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(historyRef)

    if (!snap.exists()) {
      throw new Error("Freebie not found")
    }

    const existing = snap.data() as FreebieHistoryRecord

    if (existing.orderId !== orderId) {
      throw new Error("Freebie does not belong to this order")
    }

    tx.update(historyRef, {
      result,
      dateUpdated: Timestamp.now(),
    })
  })

  return getFreebieHistory(orderId)
}

/**
 * Delete a freebie history document.
 */
const deleteFreebie = async (
  orderId: string,
  freebieId: string
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  const db = firebaseFunctions.db
  const historyRef = getHistoryRef(freebieId)

  if (!historyRef) return null

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(historyRef)

    if (!snap.exists()) {
      throw new Error("Freebie not found")
    }

    const existing = snap.data() as FreebieHistoryRecord

    if (existing.orderId !== orderId) {
      throw new Error("Freebie does not belong to this order")
    }

    tx.delete(historyRef)
  })

  return getFreebieHistory(orderId)
}

export const freebiesFirebase = {
  getFreebieById,
  getFreebieHistory,
  addFreebie,
  updateFreebie,
  updateFreebieResult,
  deleteFreebie,
}
