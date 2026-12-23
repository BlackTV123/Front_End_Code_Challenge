import { useState } from 'react'
import { LogOut, UserRound } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { AuthError } from '../auth/api.ts'
import { useAuth } from '../auth/context.ts'
import { FormAlert } from './FormAlert.tsx'

export function AccountNav() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    setErrorMessage('')
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      setErrorMessage(error instanceof AuthError ? error.message : 'Could not sign out. Please try again.')
      setSigningOut(false)
    }
  }

  return (
    <nav className="account-nav" aria-label="Account">
      <NavLink to="/account" className="profile-link" aria-label="Profile">
        <UserRound size={18} aria-hidden="true" />
        <span>Profile</span>
      </NavLink>
      <button type="button" className="button button-secondary" onClick={signOut} disabled={signingOut}>
        <LogOut size={17} aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
      <FormAlert message={errorMessage} />
    </nav>
  )
}
