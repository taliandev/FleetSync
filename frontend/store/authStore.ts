import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface User {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'manager' | 'driver'
  status: string
}

interface AuthState {
  token: string | null
  user: User | null
  isAuthenticated: boolean
  _hasHydrated: boolean
  setAuth: (token: string, user: User) => void
  logout: () => void
  setHasHydrated: (value: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      isAuthenticated: false,
      _hasHydrated: false,
      setAuth: (token, user) => {
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('token', token)
          } catch {}
        }
        set({ token, user, isAuthenticated: true })
      },
      logout: () => {
        if (typeof window !== 'undefined') {
          try {
            localStorage.removeItem('token')
          } catch {}
        }
        set({ token: null, user: null, isAuthenticated: false })
      },
      setHasHydrated: (value) => {
        set({ _hasHydrated: value })
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return localStorage
        }
        return {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      }),
      onRehydrateStorage: () => {
        return (state, error) => {
          if (error) {
            console.error('Error rehydrating auth store:', error)
            return
          }
          
          if (!state) return
          
          // Update isAuthenticated based on token after rehydration
          if (state.token && state.user) {
            state.isAuthenticated = true
          } else {
            state.isAuthenticated = false
          }
          
          // Mark as hydrated
          state.setHasHydrated(true)
        }
      },
    }
  )
)

