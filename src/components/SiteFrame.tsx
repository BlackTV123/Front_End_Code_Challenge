import { ArrowUpRight, Asterisk } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function SiteFrame({ children, headerAction }: { children: ReactNode; headerAction?: ReactNode }) {
  return (
    <div className="site-frame">
      <header className="site-header">
        <Link to="/" className="brand" aria-label="Khaojai IT home">
          <span className="brand-mark"><Asterisk size={25} strokeWidth={3} aria-hidden="true" /></span>
          <span>Khaojai<span className="brand-it"> IT</span></span>
        </Link>
        {headerAction ?? (
          <a className="about-link" href="https://khaojai.it/" target="_blank" rel="noreferrer">
            About Khaojai IT <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
      </header>
      {children}
      <footer className="site-footer">© {new Date().getFullYear()} Khaojai IT</footer>
    </div>
  )
}
