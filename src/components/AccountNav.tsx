import { useState } from 'react'
import { CircleAlert, LogOut, UserRound } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { AuthError } from '../auth/api.ts'
import { useAuth } from '../auth/context.ts'

export function AccountNav() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    if (pending) return
    setPending(true)
    setError('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setError(error instanceof AuthError ? error.message : 'Could not sign out. Please try again.')
      setPending(false)
    }
  }

  return (
    <nav className="account-nav" aria-label="Account">
      <NavLink to="/account" className="profile-link" aria-label="Profile">
        <UserRound size={18} aria-hidden="true" />
        <span>Profile</span>
      </NavLink>
      <button type="button" className="button button-secondary" onClick={signOut} disabled={pending}>
        <LogOut size={17} aria-hidden="true" /> {pending ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p className="form-alert" role="alert"><CircleAlert size={18} aria-hidden="true" />{error}</p>}
    </nav>
  )
}
