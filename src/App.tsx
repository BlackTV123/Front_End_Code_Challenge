import { CircleAlert, LoaderCircle } from 'lucide-react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { useAuth } from './auth/context.ts'
import { SiteFrame } from './components/SiteFrame.tsx'
import './App.css'
import { AccountPage } from './pages/AccountPage.tsx'
import { AuthPage } from './pages/AuthPage.tsx'
import { HomePage } from './pages/HomePage.tsx'

function NotFound() {
  return (
    <SiteFrame title="Page not found | Khaojai IT">
      <main className="status-page">
        <h1>Page not found</h1>
        <p>Check the address or return to the home page.</p>
        <Link to="/" className="button button-primary">Go home</Link>
      </main>
    </SiteFrame>
  )
}

function SessionGate() {
  const { session, retry } = useAuth()

  if (session.status === 'loading') {
    return (
      <SiteFrame>
        <main className="status-page" role="status">
          <LoaderCircle className="spinner" size={27} aria-hidden="true" />
          <p>Checking your session…</p>
        </main>
      </SiteFrame>
    )
  }

  if (session.status === 'unavailable') {
    return (
      <SiteFrame>
        <main className="status-page">
          <CircleAlert size={27} aria-hidden="true" />
          <h1>Could not check your session</h1>
          <p>Check your connection and try again.</p>
          <button className="button button-primary" onClick={retry}>Try again</button>
        </main>
      </SiteFrame>
    )
  }

  return <Outlet />
}

function AppRoutes() {
  const { session } = useAuth()
  const user = session.status === 'authenticated' ? session.user : null
  const goToAccount = <Navigate to="/account" replace />
  const goToLogin = <Navigate to="/login" replace />

  return (
    <Routes>
      <Route path="/" element={<HomePage signedIn={Boolean(user)} />} />
      <Route element={<SessionGate />}>
        <Route path="/login" element={user ? goToAccount : <AuthPage key="login" mode="login" />} />
        <Route path="/register" element={user ? goToAccount : <AuthPage key="register" mode="register" />} />
        <Route path="/account" element={user ? <AccountPage user={user} /> : goToLogin} />
        <Route path="*" element={<NotFound />} />
      </Route>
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
