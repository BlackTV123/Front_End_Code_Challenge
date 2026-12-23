import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import wordmark from '../assets/kaojai-ai-wordmark.svg'
import { useAuth } from '../auth/context.ts'
import { AccountNav } from './AccountNav.tsx'

type SiteFrameProps = { children: ReactNode; headerAction?: ReactNode; className?: string }

export function SiteFrame({ children, headerAction, className }: Readonly<SiteFrameProps>) {
  const { session } = useAuth()

  return (
    <div className={className ? `site-frame ${className}` : 'site-frame'}>
      <header className="site-header">
        <Link to="/" className="brand" aria-label="KaoJai.ai home">
          <img src={wordmark} alt="" width="630" height="145" />
        </Link>
        {session.status === 'authenticated' ? <AccountNav /> : headerAction}
      </header>
      {children}
      <footer className="site-footer">© {new Date().getFullYear()} Khaojai IT</footer>
    </div>
  )
}
