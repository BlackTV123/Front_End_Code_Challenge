import type { Credentials, FieldErrors, Registration, SessionInfo } from '../../shared/auth.ts'

export class AuthError extends Error {
  readonly status: number
  readonly fields?: FieldErrors

  constructor(message: string, status: number, fields?: FieldErrors) {
    super(message)
    this.name = 'AuthError'
    this.status = status
    this.fields = fields
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/auth/${path}`, { credentials: 'same-origin', ...options })
  } catch (error) {
    if (options?.signal?.aborted) throw error
    throw new AuthError('Could not connect. Check your connection and try again.', 0)
  }

  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => null)
  if (!response.ok || body === null) {
    const message = body?.message ?? 'Something went wrong. Please try again.'
    throw new AuthError(message, response.status, body?.fields)
  }
  return body as T
}

function post<T>(path: string, body: object = {}) {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export const authApi = {
  session({ signal, checkOnly }: { signal: AbortSignal; checkOnly: boolean }) {
    const path = checkOnly ? 'session?checkOnly=1' : 'session'
    return request<SessionInfo>(path, { signal })
  },
  login: (credentials: Credentials) => post<SessionInfo>('login', credentials),
  register: (registration: Registration) => post<SessionInfo>('register', registration),
  logout: () => post<void>('logout'),
}
