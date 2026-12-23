import { useEffect } from 'react'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { useAuth } from './auth/context.ts'
import { SiteFrame } from './components/SiteFrame.tsx'
import { AccountPage } from './pages/AccountPage.tsx'
import { AuthPage } from './pages/AuthPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import './App.css'

function NotFound() {
  useEffect(() => {
    document.title = 'Page not found | Khaojai IT'
  }, [])

  return (
    <SiteFrame>
      <main className="status-page">
        <h1>Page not found</h1>
        <p>Check the address or return to the home page.</p>
        <Link to="/" className="button button-primary">Go home</Link>
      </main>
    </SiteFrame>
  )
}

function AppRoutes() {
  const { session, retry } = useAuth()
  const { pathname } = useLocation()

  if (pathname === '/') return <HomePage signedIn={session.status === 'authenticated'} />

  if (session.status === 'loading' || session.status === 'unavailable') {
    return (
      <SiteFrame>
        <main className="status-page" role={session.status === 'loading' ? 'status' : undefined}>
          {session.status === 'loading' ? (
            <><LoaderCircle className="spinner" size={27} aria-hidden="true" /><p>Checking your session…</p></>
          ) : (
            <>
              <CircleAlert size={27} aria-hidden="true" />
              <h1>Could not check your session</h1>
              <p>Check your connection and try again.</p>
              <button className="button button-primary" onClick={retry}>Try again</button>
            </>
          )}
        </main>
      </SiteFrame>
    )
  }

  const user = session.status === 'authenticated' ? session.user : null

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/account" replace /> : <AuthPage key="login" mode="login" />} />
      <Route path="/register" element={user ? <Navigate to="/account" replace /> : <AuthPage key="register" mode="register" />} />
      <Route path="/account" element={user ? <AccountPage user={user} /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
