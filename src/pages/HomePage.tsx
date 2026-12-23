import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import robot from '../assets/kaojai-robot.svg'
import { SiteFrame } from '../components/SiteFrame.tsx'
import './HomePage.css'

export function HomePage({ signedIn }: Readonly<{ signedIn: boolean }>) {
  useEffect(() => {
    document.title = 'Khaojai IT | AI built around the way you work'
  }, [])

  return (
    <SiteFrame className="home-frame" headerAction={(
      <nav className="home-nav" aria-label="Main navigation">
        <Link className="button button-secondary" to="/login">Sign in</Link>
        <Link className="button button-primary" to="/register">Start for free</Link>
      </nav>
    )}>
      <main className="home-page">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero-content">
            <h1 id="home-title">AI built around the way you work.</h1>
            <p>We build data tools and AI agents that fit the systems your team already uses.</p>
            <Link className="button button-primary home-hero-action" to={signedIn ? '/account' : '/register'}>
              {signedIn ? 'Open your account' : 'Create an account'}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="home-hero-media">
            <img src={robot} alt="KaoJai.ai robot mascot waving" width="400" height="440" fetchPriority="high" />
          </div>
        </section>
      </main>
    </SiteFrame>
  )
}
