"use client"

import { Timestamp } from "firebase/firestore"
import { getAuth } from "firebase/auth"

import firebaseFunctions from "./firebase-functions"
import { useAuthStore } from "@/stores/auth-store"

import type { Team, TeamMember } from "@/types/teams"
import { Status } from "@/types/teams"
import { UserPermission } from "@/types/user"

const TEAMS_COLLECTION = "teams"
const USERS_COLLECTION = "users"

export const teamsFirebase = {
  /**
   * Get all active teams belonging to the current user.
   */
  getTeams: async (): Promise<Team[]> => {
    try {
      const { teamIds } = useAuthStore.getState()

      if (!teamIds?.length) return []

      const teams = await firebaseFunctions.getItemsByIds(
        TEAMS_COLLECTION,
        teamIds,
        true
      )

      return (teams || []).filter(
        (team) => team.status === Status.ACTIVE
      ) as Team[]
    } catch (error) {
      console.error("Error fetching teams:", error)
      throw error
    }
  },

  /**
   * Get a team by ID.
   */
  getTeamById: async (teamId: string): Promise<Team | null> => {
    try {
      if (!teamId) return null

      const result = await firebaseFunctions.getItem(TEAMS_COLLECTION, teamId)

      if (!Object.keys(result).length) return null

      return {
        ...result,
        id: teamId,
      } as Team
    } catch (error) {
      console.error("Error fetching team:", error)
      throw error
    }
  },

  /**
   * Create a team.
   *
   * The creator automatically becomes the first team member.
   * The user's Firestore document must already exist.
   */
  createTeam: async (data: {
    name: string
    description?: string
    logo?: string
  }): Promise<Team> => {
    try {
      const user = getAuth().currentUser

      if (!user) {
        throw new Error("User is not authenticated.")
      }

      if (!data.name?.trim()) {
        throw new Error("Team name is required.")
      }

      // Verify that the user's Firestore profile exists.
      const userData = await firebaseFunctions.getItem(
        USERS_COLLECTION,
        user.uid
      )

      if (!Object.keys(userData).length) {
        throw new Error("User profile does not exist.")
      }

      const now = Timestamp.now()

      const creator: TeamMember = {
        userId: user.uid,
        email: user.email || "",
        permission: UserPermission.ADMIN,
        status: Status.ACTIVE,
        dateJoined: now,
      }

      const teamData: Omit<Team, "id"> = {
        name: data.name.trim(),
        description: data.description || "",
        logo: data.logo || "",
        createdBy: user.uid,
        memberCount: 1,
        members: [creator],
        status: Status.ACTIVE,
        dateCreated: now,
        dateUpdated: now,
      }

      // Create the team document.
      const teamId = await firebaseFunctions.addItem(TEAMS_COLLECTION, teamData)

      if (!teamId) {
        throw new Error("Failed to create team.")
      }

      try {
        // Add the new team ID to the creator's user document.
        await firebaseFunctions.updateItem(USERS_COLLECTION, user.uid, {
          teamIds: [
            ...new Set([...((userData.teamIds || []) as string[]), teamId]),
          ],
          dateUpdated: Timestamp.now(),
        })
      } catch (error) {
        // Roll back the team document if updating the user fails.
        await firebaseFunctions.deleteItem(TEAMS_COLLECTION, teamId)

        throw error
      }

      return {
        ...teamData,
        id: teamId,
      }
    } catch (error) {
      console.error("Error creating team:", error)
      throw error
    }
  },

  /**
   * Update basic team information.
   */
  updateTeam: async (
    teamId: string,
    data: Partial<Pick<Team, "name" | "description" | "logo" | "status">>
  ): Promise<boolean> => {
    try {
      if (!teamId) {
        throw new Error("Team ID is required.")
      }

      if (data.name !== undefined && !data.name.trim()) {
        throw new Error("Team name cannot be empty.")
      }

      return await firebaseFunctions.updateTeamItem(
        TEAMS_COLLECTION,
        teamId,
        data
      )
    } catch (error) {
      console.error("Error updating team:", error)
      throw error
    }
  },

  /**
   * Get members embedded in the team document.
   */
  getTeamMembers: async (teamId: string): Promise<TeamMember[]> => {
    try {
      const team = await teamsFirebase.getTeamById(teamId)

      return team?.members || []
    } catch (error) {
      console.error("Error fetching team members:", error)
      throw error
    }
  },

  /**
   * Add a member to a team.
   * Also updates the user's teamIds.
   */
  addTeamMember: async (
    teamId: string,
    member: TeamMember
  ): Promise<boolean> => {
    try {
      if (!teamId || !member?.userId) {
        throw new Error("Team ID and user ID are required.")
      }

      const [team, userData] = await Promise.all([
        teamsFirebase.getTeamById(teamId),
        firebaseFunctions.getItem(USERS_COLLECTION, member.userId),
      ])

      if (!team) {
        throw new Error("Team does not exist.")
      }

      if (!Object.keys(userData).length) {
        throw new Error("User does not exist.")
      }

      if (team.status !== Status.ACTIVE) {
        throw new Error("Cannot add members to an inactive team.")
      }

      const members = team.members || []

      if (members.some((item) => item.userId === member.userId)) {
        throw new Error("User is already a member of this team.")
      }

      const now = Timestamp.now()

      const newMember: TeamMember = {
        ...member,
        status: Status.ACTIVE,
        dateJoined: now,
      }

      const updatedMembers = [...members, newMember]

      // Update the team document.
      const teamUpdated = await firebaseFunctions.updateTeamItem(
        TEAMS_COLLECTION,
        teamId,
        {
          members: updatedMembers,
          memberCount: updatedMembers.length,
        }
      )

      if (!teamUpdated) {
        throw new Error("Failed to update team members.")
      }

      try {
        // Update the user's team membership.
        const teamIds = (userData.teamIds || []) as string[]

        await firebaseFunctions.updateItem(USERS_COLLECTION, member.userId, {
          teamIds: [...new Set([...teamIds, teamId])],
          dateUpdated: now,
        })
      } catch (error) {
        // Restore the previous team members if user update fails.
        await firebaseFunctions.updateTeamItem(TEAMS_COLLECTION, teamId, {
          members,
          memberCount: members.length,
        })

        throw error
      }

      return true
    } catch (error) {
      console.error("Error adding team member:", error)
      throw error
    }
  },

  /**
   * Remove a member from a team.
   *
   * Automatically archives the team if its final member is removed.
   */
  removeTeamMember: async (
    teamId: string,
    userId: string
  ): Promise<boolean> => {
    try {
      if (!teamId || !userId) {
        throw new Error("Team ID and user ID are required.")
      }

      const [team, userData] = await Promise.all([
        teamsFirebase.getTeamById(teamId),
        firebaseFunctions.getItem(USERS_COLLECTION, userId),
      ])

      if (!team) {
        throw new Error("Team does not exist.")
      }

      const members = team.members || []

      const updatedMembers = members.filter(
        (member) => member.userId !== userId
      )

      if (updatedMembers.length === members.length) {
        throw new Error("User is not a member of this team.")
      }

      const now = Timestamp.now()
      const isLastMember = updatedMembers.length === 0

      const teamUpdated = await firebaseFunctions.updateTeamItem(
        TEAMS_COLLECTION,
        teamId,
        {
          members: updatedMembers,
          memberCount: updatedMembers.length,
          ...(isLastMember && { status: Status.INACTIVE }),
        }
      )

      if (!teamUpdated) {
        throw new Error("Failed to update team.")
      }

      try {
        if (Object.keys(userData).length) {
          const teamIds = (userData.teamIds || []) as string[]

          await firebaseFunctions.updateItem(USERS_COLLECTION, userId, {
            teamIds: teamIds.filter((id) => id !== teamId),
            dateUpdated: now,
          })
        }
      } catch (error) {
        // Restore the previous team state if the user update fails.
        await firebaseFunctions.updateTeamItem(TEAMS_COLLECTION, teamId, {
          members,
          memberCount: members.length,
          status: team.status,
        })

        throw error
      }

      return true
    } catch (error) {
      console.error("Error removing team member:", error)
      throw error
    }
  },

  /**
   * Archive a team.
   *
   * Existing members are marked inactive and the team ID
   * is removed from their user documents.
   */
  deleteTeam: async (teamId: string): Promise<boolean> => {
    try {
      if (!teamId) {
        throw new Error("Team ID is required.")
      }

      const team = await teamsFirebase.getTeamById(teamId)

      if (!team) {
        throw new Error("Team does not exist.")
      }

      if (team.status === Status.INACTIVE) {
        return true
      }

      const members = team.members || []
      const now = Timestamp.now()

      // Update all member user documents.
      const userResults = await Promise.all(
        members.map(async (member) => {
          const userData = await firebaseFunctions.getItem(
            USERS_COLLECTION,
            member.userId
          )

          if (!Object.keys(userData).length) return

          const teamIds = (userData.teamIds || []) as string[]

          await firebaseFunctions.updateItem(USERS_COLLECTION, member.userId, {
            teamIds: teamIds.filter((id) => id !== teamId),
            dateUpdated: now,
          })
        })
      )

      const archivedMembers = members.map((member) => ({
        ...member,
        status: Status.INACTIVE,
      }))

      const updated = await firebaseFunctions.updateTeamItem(
        TEAMS_COLLECTION,
        teamId,
        {
          members: archivedMembers,
          memberCount: 0,
          status: Status.INACTIVE,
        }
      )

      if (!updated) {
        throw new Error("Failed to archive team.")
      }

      return true
    } catch (error) {
      console.error("Error archiving team:", error)
      throw error
    }
  },
}
