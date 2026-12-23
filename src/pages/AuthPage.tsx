import { useEffect, useState } from 'react'
import type { ChangeEvent, SubmitEvent } from 'react'
import { ArrowRight, CircleAlert } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { passwordMin, validateCredentials } from '../../shared/auth.ts'
import type { AuthMode, FieldErrors } from '../../shared/auth.ts'
import { AuthError } from '../auth/api.ts'
import { useAuth } from '../auth/context.ts'
import { FormField } from '../components/FormField.tsx'
import { SiteFrame } from '../components/SiteFrame.tsx'

const emptyForm = { name: '', email: '', password: '', confirmation: '' }
type FormValues = typeof emptyForm
type Field = keyof FormValues

function validateForm(values: FormValues, mode: AuthMode) {
  const errors = validateCredentials(values, mode)
  if (mode === 'login') return errors

  if (!values.confirmation) errors.confirmation = 'Confirm your password.'
  else if (values.confirmation !== values.password) errors.confirmation = 'Passwords do not match.'
  return errors
}

export function AuthPage({ mode }: Readonly<{ mode: AuthMode }>) {
  const { login, register } = useAuth()
  const [isCurtainOpen, setCurtainOpen] = useState(false)
  const [values, setValues] = useState(emptyForm)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const isRegister = mode === 'register'
  const title = isRegister ? 'Create your account' : 'Welcome back'
  const action = isRegister ? 'Create account' : 'Sign in'
  const pendingAction = isRegister ? 'Creating account…' : 'Signing in…'
  const passwordAutocomplete = isRegister ? 'new-password' : 'current-password'

  useEffect(() => {
    document.title = `${action} | Khaojai IT`
  }, [action])

  function openCurtain() {
    if (!isCurtainOpen && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) {
      setCurtainOpen(true)
    }
  }

  function bind(name: Field) {
    return {
      name,
      value: values[name],
      error: errors[name],
      disabled: pending,
      onClick: openCurtain,
      onChange(event: ChangeEvent<HTMLInputElement>) {
        openCurtain()
        const value = event.target.value
        setValues((current) => ({ ...current, [name]: value }))
        setErrors((current) => ({ ...current, [name]: undefined }))
        setMessage('')
      },
    }
  }

  function hasValidationErrors(form: HTMLFormElement) {
    const fields = validateForm(values, mode)
    setErrors(fields)
    const [firstField] = Object.keys(fields)
    if (!firstField) return false
    const input = form.elements.namedItem(firstField)
    if (input instanceof HTMLInputElement) input.focus()
    return true
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setMessage('')

    if (hasValidationErrors(event.currentTarget)) return

    const { name, email, password } = values
    setPending(true)
    try {
      if (isRegister) await register({ name, email, password })
      else await login({ email, password })
    } catch (error) {
      if (error instanceof AuthError && error.fields) setErrors(error.fields)
      setMessage(error instanceof AuthError ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <SiteFrame>
      <main className="auth-layout" data-curtain-open={isCurtainOpen}>
        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-content">
            <nav className="auth-navigation" aria-label="Account access">
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register">Create an account</NavLink>
            </nav>
            <h1 id="auth-title">{title}</h1>
            <p className="auth-description">
              {isRegister ? 'Get started with your Khaojai IT account.' : 'Sign in to access your Khaojai IT account.'}
            </p>
            <form className="auth-form" onSubmit={submit} noValidate aria-busy={pending}>
              {isRegister && (
                <FormField {...bind('name')} label="Full name" placeholder="Alex Morgan" autoComplete="name" />
              )}
              <FormField {...bind('email')} label="Email address" type="email" placeholder="you@example.com" autoComplete="username" />
              <FormField
                {...bind('password')}
                label="Password"
                type="password"
                placeholder={isRegister ? 'Create a password' : 'Enter your password'}
                autoComplete={passwordAutocomplete}
                hint={isRegister ? `Use at least ${passwordMin} characters.` : undefined}
              />
              {isRegister && (
                <FormField {...bind('confirmation')} label="Confirm password" type="password" placeholder="Repeat your password" autoComplete="new-password" />
              )}
              {message && <p className="form-alert" role="alert"><CircleAlert size={18} aria-hidden="true" />{message}</p>}
              <button className="button button-primary" type="submit" disabled={pending}>
                {pending ? pendingAction : action}
                {!pending && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>
          </div>
        </section>
        <aside className="auth-art" aria-label="About our work" aria-hidden={isCurtainOpen || undefined}>
          <div className="art-content">
            <p className="art-title">Technology built around your work.</p>
            <p className="art-caption">Business, data, and AI consulting.</p>
          </div>
        </aside>
      </main>
    </SiteFrame>
  )
}
