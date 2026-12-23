import type { Credentials, FieldErrors, Registration, SessionInfo } from '../../shared/auth.ts'

export class AuthError extends Error {
  status: number
  fields?: FieldErrors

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
    throw new AuthError(body?.message ?? 'Something went wrong. Please try again.', response.status, body?.fields)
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
  session: (signal: AbortSignal, checkOnly: boolean) =>
    request<SessionInfo>(checkOnly ? 'session?checkOnly=1' : 'session', { signal }),
  login: (credentials: Credentials) => post<SessionInfo>('login', credentials),
  register: (registration: Registration) => post<SessionInfo>('register', registration),
  logout: () => post<void>('logout'),
}
