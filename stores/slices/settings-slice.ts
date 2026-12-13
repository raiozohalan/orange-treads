import { AppState } from "../app-store"
import { StateCreator } from "zustand"

interface AppSettings {
  showSidebar: boolean
}

export interface AppSettingsSlice {
  settings: AppSettings
  setSettings: (settings: Partial<AppSettings>) => void
}

export const initialFreebiesSlice: AppSettingsSlice = {
  settings: {
    showSidebar: false,
  },
  setSettings: () => {},
}

export const createAppSettingsSlice: StateCreator<
  AppState,
  [["zustand/persist", unknown]],
  [],
  AppSettingsSlice
> = (set): AppSettingsSlice => ({
  settings: {
    showSidebar: false,
  },
  setSettings: (settings) =>
    set((state) => ({
      settings: {
        ...state.settings,
        ...settings,
      },
    })),
})
