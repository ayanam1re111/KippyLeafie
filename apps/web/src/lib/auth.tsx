import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authApi, type User } from './api'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

type AuthContextValue = {
  user: User | null
  status: AuthStatus
  login: (identifier: string, password: string) => Promise<User>
  register: (identifier: string, password: string, displayName?: string) => Promise<User>
  logout: () => Promise<void>
  updateUser: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  useEffect(() => {
    let active = true
    authApi
      .me()
      .then((me) => {
        if (!active) return
        setUser(me)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!active) return
        setUser(null)
        setStatus('anonymous')
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (identifier: string, password: string) => {
    const me = await authApi.login({ identifier, password })
    setUser(me)
    setStatus('authenticated')
    return me
  }, [])

  const register = useCallback(
    async (identifier: string, password: string, displayName?: string) => {
      const me = await authApi.register({
        identifier,
        password,
        display_name: displayName || undefined,
      })
      setUser(me)
      setStatus('authenticated')
      return me
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Even if the network call fails, clear the local session so the user is not stuck.
    } finally {
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  const updateUser = useCallback((next: User) => setUser(next), [])

  const value = useMemo(
    () => ({ user, status, login, register, logout, updateUser }),
    [user, status, login, register, logout, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (context === null) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
