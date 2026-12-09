"use client"

import {
  collection,
  addDoc,
  getDocs,
  query,
  onSnapshot,
  updateDoc,
  doc,
  deleteDoc,
  setDoc,
  Query,
  DocumentData,
  DocumentReference,
  getDoc,
  where,
  WhereFilterOp,
  documentId,
  QueryConstraint,
  Timestamp,
  orderBy,
  limit as fbLimit,
  serverTimestamp,
} from "firebase/firestore"
import { getClientDB } from "./init"
import { tokenize } from "./search"
import { useAuthStore } from "@/stores/auth-store" // adjust to your store path

const db = getClientDB()

const addItem = async <T extends Record<string, unknown>>(
  path: string,
  item: T
): Promise<string | null> => {
  if (!db) {
    return null
  }
  try {
    // Split path to check if it's a collection or document path
    const pathParts = path.split("/")

    // If path has even number of segments, it's a document path (e.g., "users/userId")
    // If path has odd number of segments, it's a collection path (e.g., "users")
    if (pathParts.length % 2 === 0) {
      // Document path: use setDoc with the document reference
      const docRef = doc(db, ...(pathParts as [string, string, ...string[]]))
      await setDoc(docRef, item)
      console.log("Document written with ID: ", pathParts[pathParts.length - 1])
      return pathParts[pathParts.length - 1]
    } else {
      // Collection path: use addDoc to auto-generate ID
      const docRef = await addDoc(collection(db, path), item)
      console.log("Document written with ID: ", docRef.id)
      return docRef.id
    }
  } catch (e) {
    console.error("Error adding document: ", e)
    return null
  }
}

const getItem = async (
  table: string,
  id: string
): Promise<Record<string, any>> => {
  if (!db) {
    return {}
  }
  const querySnapshot = await getDoc(doc(db, table, id))
  return Object.fromEntries(Object.entries(querySnapshot.data() || {}))
}

const getItems = async (
  table: string
): Promise<Array<Record<string, any>> | null> => {
  if (!db) {
    return []
  }
  const querySnapshot = await getDocs(collection(db, table))
  return querySnapshot.docs.map((doc) => ({
    ...Object.fromEntries(Object.entries(doc.data() || {})),
    id: doc.id,
  }))
}

const queryItems = async (
  firestoreQuery: Query
): Promise<Array<Record<string, any>> | null> => {
  if (!db) {
    return []
  }
  const querySnapshot = await getDocs(firestoreQuery as Query<DocumentData>)
  return querySnapshot.docs.map((doc) => ({
    ...Object.fromEntries(Object.entries(doc.data() || {})),
    id: doc.id,
  }))
}

// Convenience wrapper for the common case: query a collection where a field
// matches a value (or a DocumentReference, e.g. group_id === doc ref).
// Usage: getItemsWhere("spin_wheel_prizes", "group_id", "==", groupRef)
const getItemsWhere = async (
  table: string,
  field: string,
  op: WhereFilterOp,
  value: unknown
): Promise<Array<Record<string, any>> | null> => {
  if (!db) {
    return []
  }
  const q = query(collection(db, table), where(field, op, value))
  return queryItems(q)
}

const IN_QUERY_LIMIT = 30 // Firestore "in" max (use 10 on older SDKs)

// Fetch many documents from a collection by their document IDs.
// Chunks the IDs because Firestore's "in" operator has a value limit.
// Returned order follows `ids`; IDs that don't exist are skipped.
// Usage: getItemsByIds("spin_wheel_prizes", ["id1", "id2", "id3"])
const getItemsByIds = async (
  table: string,
  ids: string[],
  isUnique: boolean = false
): Promise<Array<Record<string, any>> | null> => {
  if (!db) {
    return []
  }

  const uniqueIds = isUnique
    ? [...new Set(ids.filter(Boolean))]
    : ids.filter(Boolean)
  if (uniqueIds.length === 0) {
    return []
  }

  const chunks: string[][] = []
  for (let i = 0; i < uniqueIds.length; i += IN_QUERY_LIMIT) {
    chunks.push(uniqueIds.slice(i, i + IN_QUERY_LIMIT))
  }

  const snapshots = await Promise.all(
    chunks.map((chunk) =>
      getDocs(query(collection(db, table), where(documentId(), "in", chunk)))
    )
  )

  const byId = new Map<string, Record<string, any>>()
  snapshots.forEach((snap) =>
    snap.docs.forEach((d) =>
      byId.set(d.id, {
        ...Object.fromEntries(Object.entries(d.data() || {})),
        id: d.id,
      })
    )
  )

  return uniqueIds
    .map((id) => byId.get(id))
    .filter((item): item is Record<string, any> => Boolean(item))
}

/**
 * Get documents where a date field falls between start and end (inclusive).
 * Usage: getItemsByDateRange("products_table", "dateCreated", startDate, endDate)
 */
const getItemsByDateRange = async (
  table: string,
  field: string,
  start: Date,
  end: Date,
  extraConstraints: QueryConstraint[] = []
): Promise<Array<Record<string, any>>> => {
  if (!db) return []

  // Cover the whole end day (23:59:59.999)
  const endOfDay = new Date(end)
  endOfDay.setHours(23, 59, 59, 999)

  const startOfDay = new Date(start)
  startOfDay.setHours(0, 0, 0, 0)

  const q = query(
    collection(db, table),
    where(field, ">=", Timestamp.fromDate(startOfDay)),
    where(field, "<=", Timestamp.fromDate(endOfDay)),
    orderBy(field, "desc"),
    ...extraConstraints
  )

  return (await queryItems(q)) ?? []
}

// Real-time updates
const subscribeToItems = (
  table: string,
  callback: (items: Array<Record<string, any>>) => void
) => {
  if (!db) {
    return
  }
  const q = query(collection(db, table))
  return onSnapshot(q, (querySnapshot) => {
    const items = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...Object.fromEntries(Object.entries(doc.data() || {})),
    }))
    callback(items)
  })
}

const updateItem = async (
  table: string,
  id: string,
  data: Record<string, any>
) => {
  if (!db) {
    return null
  }
  const itemRef = doc(db, table, id)
  const result = await updateDoc(itemRef, data)
  return result
}

const deleteItem = async (table: string, id: string): Promise<void> => {
  if (!db) {
    return
  }
  const result = await deleteDoc(doc(db, table, id))
  return result
}

// Returns a DocumentReference for a given collection + id, useful for
// building `where("field", "==", ref)` queries or writing a ref field.
const getRef = (table: string, id: string): DocumentReference | null => {
  if (!db) {
    return null
  }
  return doc(db, table, id)
}

/**
 * Search a collection using the `searchKeywords` array field.
 * - With a term: queries by the longest token (most selective) and filters
 *   the remaining tokens client-side.
 * - Without a term: runs the constraints alone (filters-only mode).
 * - With neither: returns [].
 * Usage: searchItems("products_table", "gaming lap", { limitTo: 10 })
 */
const searchItems = async (
  table: string,
  term: string,
  options: {
    field?: string
    limitTo?: number
    constraints?: QueryConstraint[]
  } = {}
): Promise<Array<Record<string, any>>> => {
  if (!db) return []

  const { field = "searchKeywords", limitTo = 20, constraints = [] } = options
  const tokens = tokenize(term)

  // Filters only: no search term, so skip the keyword query
  if (tokens.length === 0) {
    const q = query(collection(db, table), ...constraints, fbLimit(limitTo))
    return (await queryItems(q)) ?? []
  }

  const [primary] = [...tokens].sort((a, b) => b.length - a.length)
  const isSingleToken = tokens.length === 1

  const q = query(
    collection(db, table),
    where(field, "array-contains", primary),
    ...constraints,
    // With multiple tokens, limit after client-side filtering instead
    ...(isSingleToken ? [fbLimit(limitTo)] : [])
  )

  const results = (await queryItems(q)) ?? []

  return results
    .filter((item) => {
      const keywords: string[] = item[field] ?? []
      return tokens.every((t) => keywords.includes(t))
    })
    .slice(0, limitTo)
}

/**
 * Fetch docs belonging to the ACTIVE team only.
 * Runs a single `teamId == activeTeamId` query, which the security rules can
 * verify. Defaults to activeTeamId from the auth store; pass `teamId` to override.
 * Extra constraints (e.g. orderBy) may need a composite index with teamId.
 * Usage: getItemsByActiveTeam("orders_table")
 */
const getItemsByActiveTeam = async (
  table: string,
  options: {
    teamId?: string | null
    field?: string
    constraints?: QueryConstraint[]
  } = {}
): Promise<Array<Record<string, any>>> => {
  if (!db) return []

  const {
    teamId = useAuthStore.getState().activeTeamId,
    field = "teamId",
    constraints = [],
  } = options

  if (!teamId) return []

  return (
    (await queryItems(
      query(collection(db, table), where(field, "==", teamId), ...constraints)
    )) ?? []
  )
}

// Team to stamp on newly created docs (orders/freebies hold a single teamId string).
const getActiveTeamId = (): string | null =>
  useAuthStore.getState().activeTeamId

// ---------------------------------------------------------------------------
// Team-scoped CRUD (signed-in users). Security rules are the real enforcement;
// these helpers just keep the client in line with them.
// For guest pages (e.g. the public spin page) use plain getItem instead.
// ---------------------------------------------------------------------------

/**
 * Get a single doc by ID, only if it belongs to the ACTIVE team.
 * Defaults to activeTeamId from the auth store; pass `teamId` to override.
 * Returns null if it doesn't exist, belongs to another team, or the read fails.
 * Usage: getTeamItem("orders_table", orderId)
 */
const getTeamItem = async (
  table: string,
  id: string,
  teamId: string | null = useAuthStore.getState().activeTeamId
): Promise<Record<string, any> | null> => {
  if (!db || !teamId) return null

  try {
    const item = await getItem(table, id)
    if (Object.keys(item).length === 0) return null
    if (item.teamId !== teamId) return null
    return { ...item, id }
  } catch (e) {
    console.error("Error getting team item: ", e)
    return null
  }
}

/**
 * Create a doc stamped with teamId (active team by default) and audit dates.
 * Returns the new doc ID, or null on failure.
 * Usage: addTeamItem("orders_table", order)
 */
const addTeamItem = async <T extends Record<string, any>>(
  table: string,
  item: T,
  teamId: string | null = getActiveTeamId()
): Promise<string | null> => {
  if (!teamId) {
    console.error("Error adding team item: no active team")
    return null
  }
  const { id: _id, ...rest } = item
  return addItem(table, {
    ...rest,
    teamId,
    dateCreated: serverTimestamp(),
    dateUpdated: serverTimestamp(),
  })
}

/**
 * Update a doc. teamId, id and dateCreated are stripped so they can't be
 * changed (rules require teamId to stay the same); dateUpdated is refreshed.
 * Returns true on success, false on failure.
 * Usage: updateTeamItem("orders_table", orderId, order)
 */
const updateTeamItem = async (
  table: string,
  id: string,
  data: Record<string, any>
): Promise<boolean> => {
  if (!db) return false
  try {
    const { id: _id, teamId: _teamId, dateCreated: _created, ...rest } = data
    await updateDoc(doc(db, table, id), {
      ...rest,
      dateUpdated: serverTimestamp(),
    })
    return true
  } catch (e) {
    console.error("Error updating team item: ", e)
    return false
  }
}

/**
 * Delete a doc. Returns true on success, false on failure.
 * Usage: deleteTeamItem("orders_table", orderId)
 */
const deleteTeamItem = async (table: string, id: string): Promise<boolean> => {
  if (!db) return false
  try {
    await deleteDoc(doc(db, table, id))
    return true
  } catch (e) {
    console.error("Error deleting team item: ", e)
    return false
  }
}

const firebaseFunctions = {
  db,
  addItem,
  getItem,
  getItems,
  getItemsWhere,
  subscribeToItems,
  updateItem,
  deleteItem,
  queryItems,
  getItemsByIds,
  getRef,
  getItemsByDateRange,
  searchItems,
  getItemsByActiveTeam,
  getActiveTeamId,
  getTeamItem,
  addTeamItem,
  updateTeamItem,
  deleteTeamItem,
}

export default firebaseFunctions
