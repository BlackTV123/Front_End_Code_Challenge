import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Credentials, Registration } from '../../shared/auth.ts'
import { authApi, AuthError } from './api.ts'
import { authContext } from './context.ts'
import type { Session } from './context.ts'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    authApi.session(controller.signal).then(({ user }) => {
      if (!controller.signal.aborted) setSession({ status: 'authenticated', user })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setSession({ status: error instanceof AuthError && error.status === 401 ? 'guest' : 'unavailable' })
    })

    return () => controller.abort()
  }, [attempt])

  async function login(credentials: Credentials) {
    const { user } = await authApi.login(credentials)
    setSession({ status: 'authenticated', user })
  }

  async function register(registration: Registration) {
    const { user } = await authApi.register(registration)
    setSession({ status: 'authenticated', user })
  }

  async function logout() {
    await authApi.logout()
    setSession({ status: 'guest' })
  }

  function retry() {
    setSession({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  return <authContext.Provider value={{ session, login, register, logout, retry }}>{children}</authContext.Provider>
}
