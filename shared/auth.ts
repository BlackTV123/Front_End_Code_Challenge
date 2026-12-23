export type User = { id: string; name: string; email: string }
export type SessionInfo = { user: User; remainingMs: number }
export type Credentials = { email: string; password: string }
export type Registration = Credentials & { name: string }
export type FieldErrors = Partial<Record<keyof Registration | 'confirmation', string>>
export type AuthMode = 'login' | 'register'

export const passwordMin = 15
export const passwordMax = 128
const maxNameLength = 100
const maxEmailLength = 254
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

export function validateCredentials(values: Registration, mode: AuthMode): FieldErrors {
  const errors: FieldErrors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const passwordLength = Array.from(values.password).length

  if (mode === 'register') {
    if (!name) {
      errors.name = 'Enter your full name.'
    } else if (name.length > maxNameLength) {
      errors.name = `Use ${maxNameLength} characters or fewer.`
    }
  }

  if (!email) {
    errors.email = 'Enter your email address.'
  } else if (email.length > maxEmailLength || !emailPattern.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!passwordLength) {
    errors.password = 'Enter your password.'
  } else if (mode === 'register' && passwordLength < passwordMin) {
    errors.password = `Use at least ${passwordMin} characters.`
  } else if (passwordLength > passwordMax) {
    errors.password = `Use ${passwordMax} characters or fewer.`
  }

  return errors
}
