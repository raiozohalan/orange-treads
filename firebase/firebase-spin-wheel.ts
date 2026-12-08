"use client"

import {
  WheelGroup,
  WheelGroupInput,
  WheelGroupWithPrizes,
  WheelPrize,
  WheelPrizeInput,
} from "@/types/spin-wheel"
import firebaseFunctions from "./firebase-functions"

const GROUP_COLLECTION = "spin_wheel_group"
const PRIZE_COLLECTION = "spin_wheel_prizes"

// Pick prizes out of an already-fetched list, in `prizeIds` order.
// IDs that aren't in the list are skipped.
const pickPrizes = (prizeIds: string[], prizes: WheelPrize[]): WheelPrize[] => {
  const byId = new Map(prizes.map((p) => [p.id, p]))
  return prizeIds
    .filter(Boolean)
    .map((id) => byId.get(id))
    .filter((p): p is WheelPrize => Boolean(p))
}

/**
 * Fetch all spin wheel groups for the active team.
 */
export async function getWheelGroups(): Promise<WheelGroup[] | null> {
  const data = await firebaseFunctions.getItemsByActiveTeam(GROUP_COLLECTION)

  return data.length ? (data as WheelGroup[]) : null
}

/**
 * Fetch a single spin wheel group by its document ID.
 * Returns null if it doesn't exist or belongs to a team you're not in.
 * @param groupId - e.g. "XfQbC7gqYZsYuhbuBABE"
 */
export async function getWheelGroup(
  groupId: string
): Promise<WheelGroup | null> {
  const data = await firebaseFunctions.getTeamItem(GROUP_COLLECTION, groupId)

  return data ? (data as WheelGroup) : null
}

/**
 * Fetch spin wheel prizes by their Firestore document IDs.
 * Reads the active team's prizes with one team-scoped query and picks the
 * requested IDs, because rules can't verify a documentId-only "in" query.
 * @param prizeIds - IDs of documents in the spin_wheel_prizes collection
 */
export async function getItemsByIds(prizeIds: string[]): Promise<WheelPrize[]> {
  if (prizeIds.filter(Boolean).length === 0) return []

  const prizes = (await firebaseFunctions.getItemsByActiveTeam(
    PRIZE_COLLECTION
  )) as WheelPrize[]

  return pickPrizes(prizeIds, prizes)
}

/**
 * Fetch all of the active team's spin wheel groups with their prizes.
 */
export async function getWheelGroupWithPrizes(): Promise<
  WheelGroupWithPrizes[]
> {
  const [groupItems, prizeItems] = await Promise.all([
    firebaseFunctions.getItemsByActiveTeam(GROUP_COLLECTION),
    firebaseFunctions.getItemsByActiveTeam(PRIZE_COLLECTION),
  ])

  const groups = groupItems as WheelGroup[]
  const prizes = prizeItems as WheelPrize[]

  return groups.map((group) => ({
    ...group,
    prizes: pickPrizes(group.prizeIds ?? [], prizes),
  })) as WheelGroupWithPrizes[]
}

/**
 * Fetch one spin wheel group together with its prizes.
 * Throws if the group doesn't exist or isn't in one of your teams.
 */
export async function getWheelGroupPrizes(
  groupId: string
): Promise<WheelGroupWithPrizes> {
  const group = await getWheelGroup(groupId)

  if (!group) {
    throw new Error(`Wheel group not found: ${groupId}`)
  }

  const prizes = await getItemsByIds(group.prizeIds ?? [])
  return { ...group, prizes }
}

/**
 * PUBLIC version for the redeem/spin page, where the visitor may be signed out
 * and has no active team. Uses single-document reads only (no list queries),
 * which the rules allow for everyone when `allow get: if true`.
 * Throws if the group doesn't exist.
 */
export async function getPublicWheelGroupPrizes(
  groupId: string
): Promise<WheelGroupWithPrizes> {
  const data = await firebaseFunctions.getItem(GROUP_COLLECTION, groupId)

  if (!data || Object.keys(data).length === 0) {
    throw new Error(`Wheel group not found: ${groupId}`)
  }

  const group = { ...data, id: groupId } as WheelGroup
  const prizeIds = (group.prizeIds ?? []).filter(Boolean)

  // Fetch each distinct prize once, then rebuild in prizeIds order
  const uniqueIds = [...new Set(prizeIds)]
  const fetched = await Promise.all(
    uniqueIds.map(async (id) => {
      const item = await firebaseFunctions.getItem(PRIZE_COLLECTION, id)
      return Object.keys(item).length ? ({ ...item, id } as WheelPrize) : null
    })
  )

  const byId = new Map(
    fetched.filter((p): p is WheelPrize => Boolean(p)).map((p) => [p.id, p])
  )
  const prizes = prizeIds
    .map((id) => byId.get(id))
    .filter((p): p is WheelPrize => Boolean(p))

  return { ...group, prizes }
}

/**
 * Fetch all spin wheel prizes for the active team.
 */
export async function getWheelPrizes(): Promise<WheelPrize[]> {
  const items = await firebaseFunctions.getItemsByActiveTeam(PRIZE_COLLECTION)
  return items as WheelPrize[]
}

// ---------------------------------------------------------------------------
// GROUP: add / update / delete
// ---------------------------------------------------------------------------

/**
 * Create a new spin wheel group for the active team.
 * Stamps teamId, dateCreated and dateUpdated.
 * Returns the new group's document ID, or null if creation failed.
 */
export async function addWheelGroup(
  group: WheelGroupInput
): Promise<string | null> {
  const newId = await firebaseFunctions.addTeamItem(GROUP_COLLECTION, group)
  return newId ?? null
}

/**
 * Add an existing prize ID to a wheel group's `prizeIds`.
 * Always fetches the latest group first so the array isn't stale.
 * Returns the updated `prizeIds`, or null on failure.
 */
export async function addPrizeIdToWheelGroup(
  groupId: string,
  prizeId: string
): Promise<string[] | null> {
  const group = await getWheelGroup(groupId)
  if (!group) {
    console.error("Wheel group not found: ", groupId)
    return null
  }

  const currentIds = group.prizeIds ?? []
  const prizeIds = [...currentIds, prizeId]
  const updated = await updateWheelGroup(groupId, { prizeIds })

  return updated ? prizeIds : null
}

/**
 * Update an existing spin wheel group by ID.
 * Accepts a partial payload so callers can patch only the fields they need.
 * teamId and dateCreated are never overwritten; dateUpdated is refreshed.
 * Returns true on success, false on failure.
 */
export async function updateWheelGroup(
  groupId: string,
  group: Partial<WheelGroupInput>
): Promise<boolean> {
  return firebaseFunctions.updateTeamItem(GROUP_COLLECTION, groupId, group)
}

/**
 * Delete a spin wheel group by ID.
 * NOTE: this does not cascade-delete the prizes that reference this group.
 * Use deleteWheelGroupWithPrizes if you want that behavior.
 */
export async function deleteWheelGroup(groupId: string): Promise<boolean> {
  return firebaseFunctions.deleteTeamItem(GROUP_COLLECTION, groupId)
}

/**
 * Delete a spin wheel group along with every prize that references it.
 */
// export async function deleteWheelGroupWithPrizes(
//   groupId: string
// ): Promise<boolean> {
//   const prizes = await getPrizesByGroupId(groupId)
//   await Promise.all(prizes.map((prize) => deleteWheelPrize(prize.id)))
//   return await deleteWheelGroup(groupId)
// }

// ---------------------------------------------------------------------------
// PRICE: add / update / delete
// ---------------------------------------------------------------------------

/**
 * Create a new spin wheel prize for the active team.
 * Stamps teamId, dateCreated and dateUpdated.
 * Returns the new prize's document ID, or null if creation failed.
 * @param prize - all prize fields except `id`
 */
export async function addWheelPrize(
  prize: WheelPrizeInput
): Promise<string | null> {
  const newId = await firebaseFunctions.addTeamItem(PRIZE_COLLECTION, prize)

  return newId ?? null
}

/**
 * Update an existing spin wheel prize by ID.
 * If `groupId` is provided in the payload, it's converted to a
 * DocumentReference before saving (so callers pass a plain string).
 * teamId and dateCreated are never overwritten; dateUpdated is refreshed.
 */
export async function updateWheelPrize(
  prizeId: string,
  prize: Partial<Omit<WheelPrizeInput, "groupId">> & { groupId?: string }
): Promise<boolean> {
  const { groupId, ...rest } = prize
  const payload: Record<string, unknown> = { ...rest }

  if (groupId) {
    const groupRef = firebaseFunctions.getRef(GROUP_COLLECTION, groupId)
    if (!groupRef) {
      return false
    }
    payload.groupId = groupRef
  }

  return firebaseFunctions.updateTeamItem(PRIZE_COLLECTION, prizeId, payload)
}

/**
 * Delete a spin wheel prize by ID.
 */
export async function deleteWheelPrize(prizeId: string): Promise<boolean> {
  return firebaseFunctions.deleteTeamItem(PRIZE_COLLECTION, prizeId)
}
