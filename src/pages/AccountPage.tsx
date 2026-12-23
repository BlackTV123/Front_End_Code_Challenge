import { useEffect } from 'react'
import { ShieldCheck, UserRound } from 'lucide-react'
import type { User } from '../../shared/auth.ts'
import { SiteFrame } from '../components/SiteFrame.tsx'

export function AccountPage({ user }: Readonly<{ user: User }>) {
  const [firstName, lastName] = user.name.split(/\s+/u)
  const initials = [firstName, lastName].filter(Boolean).map((word) => Array.from(word)[0]).join('').toUpperCase()

  useEffect(() => {
    document.title = 'Your account | Khaojai IT'
  }, [])

  return (
    <SiteFrame>
      <main className="account-layout">
        <section className="account-banner" aria-labelledby="account-title">
          <div className="account-intro">
            <div className="heading-icon"><UserRound size={24} aria-hidden="true" /></div>
            <h1 id="account-title">Welcome, {firstName}.</h1>
            <p>Here are the details for your Khaojai IT account.</p>
          </div>
        </section>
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
