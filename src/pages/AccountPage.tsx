import { useEffect, useState } from 'react'
import { CircleAlert, LogOut, ShieldCheck, UserRound } from 'lucide-react'
import type { User } from '../../shared/auth.ts'
import { AuthError } from '../auth/api.ts'
import { useAuth } from '../auth/context.ts'
import { SiteFrame } from '../components/SiteFrame.tsx'

export function AccountPage({ user }: { user: User }) {
  const { logout } = useAuth()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [firstName, lastName] = user.name.split(/\s+/u)
  const initials = [firstName, lastName].filter(Boolean).map((word) => Array.from(word)[0]).join('').toUpperCase()

  useEffect(() => {
    document.title = 'Your account | Khaojai IT'
  }, [])

  async function signOut() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await logout()
    } catch (error) {
      setError(error instanceof AuthError ? error.message : 'Could not sign out. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return (
    <SiteFrame headerAction={(
      <button type="button" className="button button-secondary" onClick={signOut} disabled={pending}>
        <LogOut size={17} aria-hidden="true" /> {pending ? 'Signing out…' : 'Sign out'}
      </button>
    )}>
      <main className="account-layout">
        <section className="account-banner" aria-labelledby="account-title">
          <div className="account-intro">
            <div className="heading-icon"><UserRound size={24} aria-hidden="true" /></div>
            <h1 id="account-title">Welcome, {firstName}.</h1>
            <p>Here are the details for your Khaojai IT account.</p>
          </div>
        </section>
        {error && <p className="form-alert" role="alert"><CircleAlert size={18} aria-hidden="true" />{error}</p>}
        <section className="profile-card" aria-labelledby="profile-title">
          <div className="profile-header">
            <div className="avatar" aria-hidden="true">{initials}</div>
            <h2 id="profile-title">Your profile</h2>
          </div>
          <dl className="profile-details">
            <div><dt>Full name</dt><dd>{user.name}</dd></div>
            <div><dt>Email address</dt><dd>{user.email}</dd></div>
          </dl>
          <p className="profile-session"><ShieldCheck size={18} aria-hidden="true" /> Signed in</p>
        </section>
      </main>
    </SiteFrame>
  )
}
