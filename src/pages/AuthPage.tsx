import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { passwordMin, type AuthMode } from '../../shared/auth.ts'
import { FormAlert } from '../components/FormAlert.tsx'
import { FormField } from '../components/FormField.tsx'
import { SiteFrame } from '../components/SiteFrame.tsx'
import { useAuthForm } from './useAuthForm.ts'
import './AuthPage.css'

const desktopLayout = '(hover: hover) and (min-width: 1024px)'

const formText = {
  login: {
    heading: 'Welcome back',
    description: 'Sign in to access your Khaojai IT account.',
    passwordPlaceholder: 'Enter your password',
    action: 'Sign in',
    pendingAction: 'Signing in…',
  },
  register: {
    heading: 'Create your account',
    description: 'Get started with your Khaojai IT account.',
    passwordPlaceholder: 'Create a password',
    action: 'Create account',
    pendingAction: 'Creating account…',
  },
}

export function AuthPage({ mode }: Readonly<{ mode: AuthMode }>) {
  const text = formText[mode]
  const isRegistration = mode === 'register'
  const [isCurtainOpen, setCurtainOpen] = useState(false)

  function openCurtain() {
    if (!isCurtainOpen && window.matchMedia(desktopLayout).matches) {
      setCurtainOpen(true)
    }
  }

  const { fieldProps, handleSubmit, isSubmitting, message } = useAuthForm(mode, openCurtain)

  return (
    <SiteFrame title={`${text.action} | Khaojai IT`}>
      <main className="auth-layout" data-curtain-open={isCurtainOpen}>
        <section className="auth-panel" aria-labelledby="auth-title">
          <div className="auth-content">
            <nav className="auth-navigation" aria-label="Account access">
              <NavLink to="/login">Sign in</NavLink>
              <NavLink to="/register">Create an account</NavLink>
            </nav>
            <h1 id="auth-title">{text.heading}</h1>
            <p className="auth-description">{text.description}</p>

            <form className="auth-form" onSubmit={handleSubmit} noValidate aria-busy={isSubmitting}>
              {isRegistration && (
                <FormField
                  {...fieldProps('name')}
                  label="Full name"
                  placeholder="Alex Morgan"
                  autoComplete="name"
                />
              )}
              <FormField
                {...fieldProps('email')}
                label="Email address"
                type="email"
                placeholder="you@example.com"
                autoComplete="username"
              />
              <FormField
                {...fieldProps('password')}
                label="Password"
                type="password"
                placeholder={text.passwordPlaceholder}
                autoComplete={isRegistration ? 'new-password' : 'current-password'}
                hint={isRegistration ? `Use at least ${passwordMin} characters.` : undefined}
              />
              {isRegistration && (
                <FormField
                  {...fieldProps('confirmation')}
                  label="Confirm password"
                  type="password"
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                />
              )}
              <FormAlert message={message} />
              <button className="button button-primary" type="submit" disabled={isSubmitting}>
                {isSubmitting ? text.pendingAction : text.action}
                {!isSubmitting && <ArrowRight size={18} aria-hidden="true" />}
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
