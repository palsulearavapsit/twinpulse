import { create } from 'zustand'
import type { UserRole } from '../types/twin'

export interface AuthUser {
  email: string
  role: UserRole
  isDemo: boolean
}

interface AuthState {
  user: AuthUser | null
  loginDemo: (email: string, role: UserRole) => void
  setUser: (user: AuthUser) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loginDemo: (email, role) => set({ user: { email, role, isDemo: true } }),
  setUser: (user) => set({ user }),
  logout: () => set({ user: null }),
}))
