import { useNavigate } from 'react-router-dom'
import { Zap } from 'lucide-react'

export default function Footer() {
  const navigate = useNavigate()
  const SOCIAL = ['𝕏', 'ig', 'in', '⌥']
  return (
    <footer>
      {/* CTA Banner */}
      <div style={{ background: 'linear-gradient(135deg, var(--cyan), var(--cyan-dark))', padding: '48px 0', textAlign: 'center' }}>
        <div className="container">
          <h2 style={{ fontSize: 32, fontWeight: 800, color: 'white', marginBottom: 12 }}>Ready to Travel Smarter?</h2>
          <p style={{ color: 'rgba(255,255,255,0.85)', marginBottom: 24, fontSize: 16 }}>
            ✨ No credit card required &nbsp;·&nbsp; 14-day free trial
          </p>
          <a href="#" onClick={(e) => {
            e.preventDefault()
            if (localStorage.getItem('auth_user')) navigate('/plan')
            else navigate('/login', { state: { from: '/plan', mode: 'signup' } })
          }} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--navy)', color: 'white', padding: '14px 32px', borderRadius: 12, fontSize: 16, fontWeight: 600, textDecoration: 'none', transition: 'all 0.2s' }}>
            Start Planning for Free →
          </a>
        </div>
      </div>

      {/* Dark footer */}
      <div style={{ background: 'var(--navy)', color: 'white', padding: '56px 0 32px' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 48, marginBottom: 48 }}>
            {/* Brand */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,var(--cyan),var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Zap size={18} color="white" />
                </div>
                <span style={{ fontWeight: 700, fontSize: 18 }}>OrchTravel<span style={{ color: 'var(--cyan)' }}>AI</span></span>
              </div>
              <p style={{ color: '#64748B', fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
                The world's first multi-agent travel orchestration platform.
              </p>
              <div style={{ display: 'flex', gap: 12 }}>
                {SOCIAL.map((s, i) => (
                  <a key={i} href="#"
                    style={{ width: 36, height: 36, borderRadius: 8, background: '#1E293B', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', fontSize: 13, fontWeight: 700, textDecoration: 'none', transition: 'all 0.2s' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--cyan)'; (e.currentTarget as HTMLElement).style.color = 'white' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#1E293B'; (e.currentTarget as HTMLElement).style.color = '#64748B' }}>
                    {s}
                  </a>
                ))}
              </div>
            </div>

            {[
              { title: 'Product', items: ['Agents', 'Workflow', 'Pricing', 'Enterprise', 'Changelog'] },
              { title: 'Resources', items: ['Documentation', 'API Reference', 'Community', 'Blog', 'Help Center'] },
              { title: 'Company', items: ['About', 'Careers', 'Privacy', 'Terms', 'Contact'] },
            ].map(col => (
              <div key={col.title}>
                <h4 style={{ fontWeight: 700, fontSize: 14, marginBottom: 16, color: 'white' }}>{col.title}</h4>
                {col.items.map(item => (
                  <div key={item} style={{ marginBottom: 10 }}>
                    <a href="#" style={{ color: '#64748B', fontSize: 14, textDecoration: 'none', transition: 'color 0.2s' }}
                      onMouseEnter={e => (e.currentTarget.style.color = 'white')}
                      onMouseLeave={e => (e.currentTarget.style.color = '#64748B')}>{item}</a>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid #1E293B', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#475569', fontSize: 13 }}>
            <span>© 2026 OrchTravel AI Inc. All rights reserved.</span>
            <div style={{ display: 'flex', gap: 24 }}>
              <a href="#" style={{ color: '#475569', textDecoration: 'none' }}>Privacy Policy</a>
              <a href="#" style={{ color: '#475569', textDecoration: 'none' }}>Terms of Service</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
