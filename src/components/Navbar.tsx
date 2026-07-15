import { Link } from 'react-router-dom'
import { Moon, Zap } from 'lucide-react'

export default function Navbar() {
  const toggleTheme = () => {
    const hasTheme = document.documentElement.hasAttribute('data-theme')
    if (hasTheme) {
      document.documentElement.removeAttribute('data-theme')
      localStorage.setItem('theme_preference', 'light')
    } else {
      document.documentElement.setAttribute('data-theme', 'dark')
      localStorage.setItem('theme_preference', 'dark')
    }
  }

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
      background: 'var(--nav-bg)', backdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border)',
    }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--cyan), var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Zap size={18} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 18 }}>OrchTravel<span style={{ color: 'var(--cyan)' }}>AI</span></span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
          {['Features', 'Agents', 'How it Works', 'Pricing'].map(item => (
            <a key={item} href={`#${item.toLowerCase().replace(/ /g, '-')}`}
              style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-secondary)', transition: 'color 0.2s' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-secondary)')}>{item}</a>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button onClick={toggleTheme} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' }}>
            <Moon size={20} />
          </button>
          <Link to="/login" style={{ fontSize: 15, fontWeight: 500, color: 'var(--text-secondary)', textDecoration: 'none', transition: 'color 0.2s' }}>Log in</Link>
          <Link to="/signup" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--cyan)', color: 'white', padding: '9px 20px', borderRadius: 10, fontSize: 14, fontWeight: 600, textDecoration: 'none', transition: 'all 0.2s', boxShadow: '0 4px 14px rgba(6,182,212,0.25)' }}>
            Start Planning
          </Link>
        </div>
      </div>
    </nav>
  )
}
