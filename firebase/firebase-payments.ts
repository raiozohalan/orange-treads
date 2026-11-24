import {
  doc,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore"
import { Order, OrderPayment, OrderPaymentPayload } from "@/types/orders"
import { ORDERS_COLLECTION } from "./firebase-orders"
import firebaseFunctions from "./firebase-functions"

type PaymentResult = Pick<Order, "paymentHistory" | "balance"> | null

const getTotalPaid = (payments: OrderPaymentPayload[]) =>
  payments.reduce((sum, p) => sum + p.amount, 0)

const computeBalance = (order: Order, payments: OrderPaymentPayload[]) =>
  order.total - order.downPayment - getTotalPaid(payments)

const getOrderRef = (orderId: string) =>
  firebaseFunctions.db
    ? doc(firebaseFunctions.db, ORDERS_COLLECTION, orderId)
    : null

const addPayment = async (
  orderId: string,
  payment: OrderPayment
): Promise<PaymentResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const now = Timestamp.now() // serverTimestamp() is not allowed inside arrays

    const paymentHistory: OrderPayment[] = [
      ...(order.paymentHistory ?? []),
      { ...payment, dateCreated: now, dateUpdated: now },
    ]
    const balance = computeBalance(order, paymentHistory)

    tx.update(ref, { paymentHistory, balance, dateUpdated: serverTimestamp() })
    return { paymentHistory, balance }
  })
}

const updatePayment = async (
  orderId: string,
  payment: OrderPayment // full payment, must keep the existing id
): Promise<PaymentResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const current = order.paymentHistory ?? []
    const existing = current.find((p) => p.id === payment.id)
    if (!existing) throw new Error("Payment not found")

    // replace the whole item, but keep the original dateCreated
    const updated: OrderPayment = {
      ...payment,
      dateCreated: existing.dateCreated,
      dateUpdated: Timestamp.now(),
    }
    const paymentHistory = current.map((p) =>
      p.id === payment.id ? updated : p
    )
    const balance = computeBalance(order, paymentHistory)

    tx.update(ref, { paymentHistory, balance, dateUpdated: serverTimestamp() })
    return { paymentHistory, balance }
  })
}

const recalculateBalance = async (
  orderId: string
): Promise<PaymentResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)
    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const paymentHistory = order.paymentHistory ?? []
    const balance = computeBalance(order, paymentHistory)

    // skip the write if nothing drifted
    if (balance !== order.balance) {
      tx.update(ref, { balance, dateUpdated: serverTimestamp() })
    }

    return { paymentHistory, balance }
  })
}

// deletePayment stays the same

const deletePayment = async (
  orderId: string,
  paymentId: string
): Promise<PaymentResult> => {
  if (!firebaseFunctions.db) return null

  return runTransaction(firebaseFunctions.db, async (tx) => {
    const ref = getOrderRef(orderId)

    if (!ref) return null

    const snap = await tx.get(ref)
    if (!snap.exists()) throw new Error("Order not found")

    const order = snap.data() as Order
    const current = order.paymentHistory ?? []
    const paymentHistory = current.filter((p) => p.id !== paymentId)
    if (paymentHistory.length === current.length) {
      throw new Error("Payment not found")
    }

    const balance = computeBalance(order, paymentHistory)

    tx.update(ref, { paymentHistory, balance, dateUpdated: serverTimestamp() })
    return { paymentHistory, balance }
  })
}

export const paymentsFirebase = {
  addPayment,
  updatePayment,
  deletePayment,
  recalculateBalance,
}
