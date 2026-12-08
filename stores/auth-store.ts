// stores/auth-store.ts
import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

type AuthState = {
  uid: string | null
  teamIds: string[]
  activeTeamId: string | null
  // NOT persisted: false on every page load until AuthBootstrap has checked
  // auth and re-fetched users/{uid}. Gate data fetching and team UI on this.
  isReady: boolean
  setUser: (uid: string, teamIds: string[]) => void
  setActiveTeam: (teamId: string) => void
  setReady: (ready: boolean) => void
  reset: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      uid: null,
      teamIds: [],
      activeTeamId: null,
      isReady: false,

      // Called with fresh data from users/{uid} on every load.
      // Keeps the saved active team only if it is the same user and the team
      // is still in their list; otherwise falls back to the first team.
      setUser: (uid, teamIds) => {
        const { uid: prevUid, activeTeamId } = get()
        const keepActive =
          prevUid === uid && !!activeTeamId && teamIds.includes(activeTeamId)

        set({
          uid,
          teamIds,
          activeTeamId: keepActive ? activeTeamId : teamIds[0] ?? null,
        })
      },

      setActiveTeam: (activeTeamId) => {
        if (!get().teamIds.includes(activeTeamId)) return
        set({ activeTeamId })
      },

      setReady: (isReady) => set({ isReady }),

      reset: () =>
        set({ uid: null, teamIds: [], activeTeamId: null }),
    }),
    {
      name: "auth-store",
      storage: createJSONStorage(() => localStorage),
      // Persist only these; isReady always starts false.
      partialize: (state) => ({
        uid: state.uid,
        teamIds: state.teamIds,
        activeTeamId: state.activeTeamId,
      }),
    }
  )
)