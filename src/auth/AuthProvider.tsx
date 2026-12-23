import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Credentials, Registration } from '../../shared/auth.ts'
import { authApi, AuthError } from './api.ts'
import { AuthContext, type Session } from './context.ts'

const sessionCheckTimeoutMs = 10_000

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const activeCheck = useRef<AbortController | null>(null)
  const sessionChannel = useRef<BroadcastChannel | null>(null)

  const refreshSession = useCallback(({ checkOnly = false } = {}) => {
    // An older response must never replace a newer sign-in or sign-out.
    activeCheck.current?.abort()
    const controller = new AbortController()
    activeCheck.current = controller
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(sessionCheckTimeoutMs)])

    authApi.session({ signal, checkOnly })
      .then(info => {
        if (controller.signal.aborted) return
        setSession({ status: 'authenticated', ...info })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const isGuest = error instanceof AuthError && error.status === 401
        setSession({ status: isGuest ? 'guest' : 'unavailable' })
      })
  }, [])

  const recheckWithoutRenewing = useCallback(() => {
    setSession({ status: 'loading' })
    refreshSession({ checkOnly: true })
  }, [refreshSession])

  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === 'visible') refreshSession()
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) refreshSession({ checkOnly: true })
    }

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pageshow', onPageShow)
    refreshSession()

    return () => {
      activeCheck.current?.abort()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [refreshSession])

  useEffect(() => {
    if (!('BroadcastChannel' in window)) return

    const channel = new BroadcastChannel('khaojai-auth')
    sessionChannel.current = channel
    channel.onmessage = recheckWithoutRenewing

    return () => {
      channel.close()
      sessionChannel.current = null
    }
  }, [recheckWithoutRenewing])

  useEffect(() => {
    if (session.status !== 'authenticated') return
    const timer = window.setTimeout(recheckWithoutRenewing, session.remainingMs)
    return () => window.clearTimeout(timer)
  }, [recheckWithoutRenewing, session])

  function publishSession(next: Session) {
    activeCheck.current?.abort()
    setSession(next)
    sessionChannel.current?.postMessage('changed')
  }

  async function login(credentials: Credentials) {
    const info = await authApi.login(credentials)
    publishSession({ status: 'authenticated', ...info })
  }

  async function register(registration: Registration) {
    const info = await authApi.register(registration)
    publishSession({ status: 'authenticated', ...info })
  }

  async function logout() {
    await authApi.logout()
    publishSession({ status: 'guest' })
  }

  function retry() {
    setSession({ status: 'loading' })
    refreshSession()
  }

  return (
    <AuthContext.Provider value={{ session, login, register, logout, retry }}>
      {children}
    </AuthContext.Provider>
  )
}
