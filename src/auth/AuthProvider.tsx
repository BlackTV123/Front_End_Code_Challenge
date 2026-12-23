import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Credentials, Registration } from '../../shared/auth.ts'
import { authApi, AuthError } from './api.ts'
import { authContext } from './context.ts'
import type { Session } from './context.ts'

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const currentCheck = useRef<AbortController | null>(null)
  const channel = useRef<BroadcastChannel | null>(null)

  const refresh = useCallback((checkOnly = false) => {
    currentCheck.current?.abort()
    const controller = new AbortController()
    currentCheck.current = controller
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)])
    authApi.session(signal, checkOnly).then(info => {
      if (!controller.signal.aborted) setSession({ status: 'authenticated', ...info })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      setSession({ status: error instanceof AuthError && error.status === 401 ? 'guest' : 'unavailable' })
    })
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) refresh(true)
    }

    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('khaojai-auth')
      channel.current.onmessage = () => {
        setSession({ status: 'loading' })
        refresh(true)
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onRestore)
    refresh()

    return () => {
      currentCheck.current?.abort()
      channel.current?.close()
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', onRestore)
    }
  }, [refresh])

  useEffect(() => {
    if (session.status !== 'authenticated') return
    // A timer or another tab must never extend an idle session.
    const timer = window.setTimeout(() => {
      setSession({ status: 'loading' })
      refresh(true)
    }, session.remainingMs)
    return () => window.clearTimeout(timer)
  }, [refresh, session])

  function publishSession(next: Session) {
    currentCheck.current?.abort()
    setSession(next)
    channel.current?.postMessage('changed')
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
    refresh()
  }

  return <authContext.Provider value={{ session, login, register, logout, retry }}>{children}</authContext.Provider>
}
