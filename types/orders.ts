import { FieldValue, Timestamp } from "firebase/firestore"
import { PerfumeProduct, Shoes, WatchProduct } from "./products"
import { Freebies } from "./freebies"

export enum OrderStatus {
  Processing = "processing",
  Shipped = "shipped",
  Delivered = "delivered",
  Cancelled = "cancelled",
}

export type ProductDetails = (Shoes | PerfumeProduct | WatchProduct) & {
  dateCreated?: Timestamp 
  dateUpdated?: Timestamp 
}

export interface OrderItems {
  id: string
  trackingNo: string
  discount: number
  status: OrderStatus
  total: number
  profit: number
  productDetails: ProductDetails
}

export enum PaymentMethod {
  Cash = "cash",
  EWallet = "e_wallet",
  BankTransfer = "bank_transfer",
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.Cash]: "Cash",
  [PaymentMethod.EWallet]: "E-Wallet",
  [PaymentMethod.BankTransfer]: "Bank Transfer",
}

export enum EWalletProvider {
  GCash = "gcash",
  Maya = "maya",
  Other = "other",
}

export enum Bank {
  BDO = "bdo",
  BPI = "bpi",
  Metrobank = "metrobank",
  UnionBank = "unionbank",
  Landbank = "landbank",
  Other = "other",
}

interface BasePayment {
  id: string
  amount: number
  date: string
  note?: string
  dateCreated?: Timestamp 
  dateUpdated?: Timestamp 
}

export interface CashPayment extends BasePayment {
  paymentMethod: PaymentMethod.Cash
}

export interface EWalletPayment extends BasePayment {
  paymentMethod: PaymentMethod.EWallet
  eWalletProvider: EWalletProvider
  referenceNo: string
}

export interface BankPayment extends BasePayment {
  paymentMethod: PaymentMethod.BankTransfer
  bank: Bank
  referenceNo: string
}

export type OrderPayment = CashPayment | EWalletPayment | BankPayment
export type OrderPaymentPayload = Omit<CashPayment | EWalletPayment | BankPayment, "dateCreated" | "dateUpdated"> & {
  dateCreated?: FieldValue 
  dateUpdated?: FieldValue 
}

export interface Order {
  id?: string
  customerName: string
  downPayment: number
  address: string
  orderItems: OrderItems[]
  paymentHistory?: OrderPayment[]
  freebiesHistory?: Freebies[]
  total: number
  profit: number
  discount: number
  balance: number
}

export interface OrderWithAuditFields extends Order {
  dateCreated: Timestamp 
  dateUpdated: Timestamp 
}
