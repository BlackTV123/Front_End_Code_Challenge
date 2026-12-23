import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { ArrowRight, Asterisk, CircleAlert, KeyRound, LockKeyhole, Mail, UserRound, UserRoundPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { passwordMin, validateCredentials } from '../../shared/auth.ts'
import type { AuthMode, FieldErrors } from '../../shared/auth.ts'
import courtyard from '../assets/courtyard.webp'
import { AuthError } from '../auth/api.ts'
import { useAuth } from '../auth/context.ts'
import { FormField } from '../components/FormField.tsx'
import { SiteFrame } from '../components/SiteFrame.tsx'

const emptyForm = { name: '', email: '', password: '', confirmation: '' }
type Field = keyof typeof emptyForm

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { login, register } = useAuth()
  const [values, setValues] = useState(emptyForm)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const isRegister = mode === 'register'
  const title = isRegister ? 'Create your account' : 'Welcome back'
  const action = isRegister ? 'Create account' : 'Sign in'
  const passwordAutocomplete = isRegister ? 'new-password' : 'current-password'

  useEffect(() => {
    document.title = `${action} | Khaojai IT`
  }, [action])

  function bind(name: Field) {
    return {
      name,
      value: values[name],
      error: errors[name],
      disabled: pending,
      onChange(event: ChangeEvent<HTMLInputElement>) {
        const value = event.target.value
        setValues((current) => ({ ...current, [name]: value }))
        setErrors((current) => ({ ...current, [name]: undefined }))
        setMessage('')
      },
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setMessage('')

    const { confirmation, ...registration } = values
    const fieldErrors = validateCredentials(registration, mode)
    if (isRegister && !confirmation) {
      fieldErrors.confirmation = 'Confirm your password.'
    } else if (isRegister && confirmation !== registration.password) {
      fieldErrors.confirmation = 'Passwords do not match.'
    }
    const invalidFields = Object.keys(fieldErrors)
    setErrors(fieldErrors)
    if (invalidFields.length) {
      const input = event.currentTarget.elements.namedItem(invalidFields[0])
      if (input instanceof HTMLInputElement) input.focus()
      return
    }

    setPending(true)
    try {
      if (isRegister) await register(registration)
      else await login({ email: values.email, password: values.password })
    } catch (error) {
      if (error instanceof AuthError && error.fields) setErrors(error.fields)
      setMessage(error instanceof AuthError ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <SiteFrame>
      <main className="auth-layout">
        <aside className="auth-art" aria-label="About our work">
          <img src={courtyard} alt="" fetchPriority="high" width="1024" height="1536" />
          <div className="art-content">
            <Asterisk size={35} strokeWidth={2.5} aria-hidden="true" />
            <div>
              <p className="art-title">Technology built<br />around your work.</p>
              <p className="art-caption">Business, data, and AI consulting.</p>
            </div>
          </div>
        </aside>
        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-content">
            <div className="heading-icon" aria-hidden="true">
              {isRegister ? <UserRoundPlus size={24} /> : <KeyRound size={24} />}
            </div>
            <h1 id="auth-title">{title}</h1>
            <p className="auth-description">
              {isRegister ? 'Get started with your Khaojai IT account.' : 'Sign in to access your Khaojai IT account.'}
            </p>
            <form className="auth-form" onSubmit={submit} noValidate aria-busy={pending}>
              {isRegister && (
                <FormField {...bind('name')} label="Full name" placeholder="Alex Morgan" autoComplete="name" icon={<UserRound />} />
              )}
              <FormField {...bind('email')} label="Email address" type="email" placeholder="you@example.com" autoComplete="username" icon={<Mail />} />
              <FormField
                {...bind('password')}
                label="Password"
                type="password"
                placeholder={isRegister ? 'Create a password' : 'Enter your password'}
                autoComplete={passwordAutocomplete}
                hint={isRegister ? `Use at least ${passwordMin} characters.` : undefined}
                icon={<LockKeyhole />}
              />
              {isRegister && (
                <FormField {...bind('confirmation')} label="Confirm password" type="password" placeholder="Repeat your password" autoComplete="new-password" icon={<LockKeyhole />} />
              )}
              {message && <p className="form-alert" role="alert"><CircleAlert size={18} aria-hidden="true" />{message}</p>}
              <button className="button button-primary" type="submit" disabled={pending}>
                {pending ? (isRegister ? 'Creating account…' : 'Signing in…') : action}
                {!pending && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>
            <p className="auth-switch">
              {isRegister ? 'Already have an account?' : 'New to Khaojai IT?'}{' '}
              <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
            </p>
          </div>
        </section>
      </main>
    </SiteFrame>
  )
}
