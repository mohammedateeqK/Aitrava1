import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Globe, IndianRupee, CalendarDays, Mic, ArrowRight } from 'lucide-react'

const TAGS = ['Adventure', 'Culture', 'Shopping', 'Wellness', 'Wheelchair-friendly', 'Family']

export default function Hero() {
  const navigate = useNavigate()
  const [activeTags, setActiveTags] = useState<string[]>(['Adventure'])
  const toggle = (t: string) => setActiveTags(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t])

  return (
    <section style={{ paddingTop: 120, paddingBottom: 80, background: 'linear-gradient(160deg,#F0F9FF 0%,#F8FAFC 50%,#FDF4FF 100%)', minHeight: '90vh', display: 'flex', alignItems: 'center' }}>
      <div className="container" style={{ textAlign: 'center', width: '100%' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'white', border: '1px solid var(--border)', borderRadius: 999, padding: '7px 16px', marginBottom: 32, fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', boxShadow: 'var(--shadow-sm)' }}>
          <span className="live-dot" />
          Multi-Agent AI Travel Orchestrator Live v2.0
        </div>

        <h1 style={{ fontSize: 'clamp(44px,7vw,80px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-2px', marginBottom: 24 }}>
          Plan Your Entire Trip<br />
          <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontStyle: 'italic' }}>
            with AI Agents
          </span>
        </h1>

        <p style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto 48px', lineHeight: 1.7 }}>
          Orchestrated multi-agent intelligence that automates travel planning,
          budget optimization, real-time re-planning, and personalized itineraries.
        </p>

        <div className="card" style={{ maxWidth: 720, margin: '0 auto', padding: 24, textAlign: 'left', boxShadow: 'var(--shadow-lg)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
            {[
              { icon: <Globe size={18} style={{ color: 'var(--cyan)' }} />, ph: 'Where do you want to go?' },
              { icon: <IndianRupee size={18} style={{ color: 'var(--green)' }} />, ph: 'Budget' },
              { icon: <CalendarDays size={18} style={{ color: 'var(--orange)' }} />, ph: 'Dates' },
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: 12, padding: '12px 16px' }}>
                {f.icon}
                <input placeholder={f.ph} style={{ border: 'none', background: 'transparent', fontSize: 14, width: '100%' }} />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {TAGS.map(t => (
              <button key={t} onClick={() => toggle(t)}
                style={{ display: 'inline-flex', alignItems: 'center', padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s', border: activeTags.includes(t) ? '1.5px solid var(--cyan)' : '1.5px solid var(--border)', background: activeTags.includes(t) ? '#ECFEFF' : 'white', color: activeTags.includes(t) ? 'var(--cyan)' : 'var(--text-secondary)' }}>
                {t}
              </button>
            ))}
          </div>

          <div style={{ marginBottom: 16 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'linear-gradient(135deg,#EC4899,#EF4444)', color: 'white', borderRadius: 999, padding: '5px 14px', fontSize: 12, fontWeight: 700 }}>
              ⚡ Quick Trip Mode
              <span style={{ background: 'rgba(255,255,255,0.3)', borderRadius: 999, padding: '1px 7px', fontSize: 11 }}>10</span>
            </span>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <a href="#" onClick={(e) => {
              e.preventDefault()
              if (localStorage.getItem('auth_user')) navigate('/plan')
              else navigate('/login', { state: { from: '/plan', mode: 'signup' } })
            }} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--cyan)', color: 'white', padding: 14, borderRadius: 12, fontSize: 15, fontWeight: 600, textDecoration: 'none' }}>
              Start Planning <ArrowRight size={18} />
            </a>
            <button style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--navy)', color: 'white', padding: '14px 24px', borderRadius: 12, fontSize: 15, fontWeight: 600, border: 'none', cursor: 'pointer' }}>
              <Mic size={18} /> Voice
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
