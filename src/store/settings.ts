import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePref = 'dark' | 'light' | 'system'
export type Level = 'beginner' | 'intermediate' | 'advanced'

export interface Profile {
  name: string
  level: Level
  interests: string[]
  activities: string[]
  /** 0 = Sunday … 6 = Saturday */
  workoutDays: number[]
  reminder: { enabled: boolean; time: string }
}

interface SettingsState {
  theme: ThemePref
  sound: boolean
  onboarded: boolean
  profile: Profile
  setTheme: (t: ThemePref) => void
  setSound: (v: boolean) => void
  updateProfile: (p: Partial<Profile>) => void
  completeOnboarding: () => void
  resetAll: () => void
}

export const defaultProfile: Profile = {
  name: '', level: 'beginner', interests: [], activities: [],
  workoutDays: [1, 3, 5], reminder: { enabled: false, time: '18:00' },
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      sound: true,
      onboarded: false,
      profile: defaultProfile,
      setTheme: (theme) => set({ theme }),
      setSound: (sound) => set({ sound }),
      updateProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      completeOnboarding: () => set({ onboarded: true }),
      resetAll: () => set({ theme: 'system', onboarded: false, profile: defaultProfile }),
    }),
    { name: 'fitr-settings', version: 1 },
  ),
)
