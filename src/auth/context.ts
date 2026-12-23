import { createContext, useContext } from 'react'
import type { Credentials, Registration, SessionInfo } from '../../shared/auth.ts'

export type Session =
  | { status: 'loading' | 'guest' | 'unavailable' }
  | ({ status: 'authenticated' } & SessionInfo)

type AuthContext = {
  session: Session
  login: (credentials: Credentials) => Promise<void>
  register: (registration: Registration) => Promise<void>
  logout: () => Promise<void>
  retry: () => void
}

export const authContext = createContext<AuthContext | null>(null)

export function useAuth() {
  const auth = useContext(authContext)
  if (!auth) throw new Error('The authentication provider is missing.')
  return auth
}
