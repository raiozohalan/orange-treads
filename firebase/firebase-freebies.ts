import {
  doc,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore"
import { Order } from "@/types/orders"
import { Freebies, FreebiesPayload, FreebiesResult } from "@/types/freebies"
import { ORDERS_COLLECTION } from "./firebase-orders"
import firebaseFunctions from "./firebase-functions"

type FreebiesHistoryResult = Pick<Order, "freebiesHistory"> | null

type NewFreebie = Omit<FreebiesPayload, "id" | "type">
type UpdateFreebieInput = Pick<Freebies, "id" | "wheelGroupId">

const getOrderRef = (orderId: string) =>
  firebaseFunctions.db
    ? doc(firebaseFunctions.db, ORDERS_COLLECTION, orderId)
    : null

const addFreebie = async (
  orderId: string,
  freebie: NewFreebie
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const now = Timestamp.now() // serverTimestamp() is not allowed inside arrays

    const freebiesHistory: Freebies[] = [
      ...(order.freebiesHistory ?? []),
      {
        ...freebie,
        result: null,
        id: crypto.randomUUID(),
        dateCreated: now,
        dateUpdated: now,
      },
    ]

    tx.update(ref, { freebiesHistory, dateUpdated: serverTimestamp() })
    return { freebiesHistory }
  })
}

const updateFreebie = async (
  orderId: string,
  freebie: UpdateFreebieInput
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const current = order.freebiesHistory ?? []

    const freebiesHistory = current.map((f) =>
      f.id === freebie.id
        ? {
            ...f,
            ...freebie,
            dateUpdated: Timestamp.now(),
          }
        : f
    )

    tx.update(ref, { freebiesHistory, dateUpdated: serverTimestamp() })
    return { freebiesHistory }
  })
}

const updateFreebieResult = async (
  orderId: string,
  freebieId: string,
  result: FreebiesResult
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const current = order.freebiesHistory ?? []
    const existing = current.find((f) => f.id === freebieId)
    if (!existing) throw new Error("Freebie not found")

    const updated: Freebies = {
      ...existing, // keep every other field as is
      result,
      dateUpdated: Timestamp.now(),
    }
    const freebiesHistory = current.map((f) =>
      f.id === freebieId ? updated : f
    )

    tx.update(ref, { freebiesHistory, dateUpdated: serverTimestamp() })
    return { freebiesHistory }
  })
}

const deleteFreebie = async (
  orderId: string,
  freebieId: string
): Promise<FreebiesHistoryResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const current = order.freebiesHistory ?? []
    const freebiesHistory = current.filter((f) => f.id !== freebieId)
    if (freebiesHistory.length === current.length) {
      throw new Error("Freebie not found")
    }

    tx.update(ref, { freebiesHistory, dateUpdated: serverTimestamp() })
    return { freebiesHistory }
  })
}

export const freebiesFirebase = {
  addFreebie,
  updateFreebie,
  updateFreebieResult,
  deleteFreebie,
}
