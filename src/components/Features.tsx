import { Mic, Shield, Compass, Database } from 'lucide-react'

const FEATURES = [
  { icon: <Mic size={28} color="#EF4444" />, bg: '#FEF2F2', title: 'Voice Assistant', desc: 'Natural language interaction for hands-free updates.' },
  { icon: <Shield size={28} color="#EF4444" />, bg: '#FEF2F2', title: 'Safety Advisor', desc: 'Real-time alerts and emergency contact integration.' },
  { icon: <Compass size={28} color="#10B981" />, bg: '#ECFDF5', title: 'Local Discovery', desc: 'Finds hidden gems and authentic local experiences.' },
  { icon: <Database size={28} color="#8B5CF6" />, bg: '#F5F3FF', title: 'RAG Knowledge', desc: 'Retrieves accurate travel info from trusted sources.' },
]

export default function Features() {
  return (
    <section id="features" style={{ padding: '80px 0', background: 'white' }}>
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <h2 style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-1px', marginBottom: 16 }}>
            Everything You Need to{' '}
            <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Travel Smarter</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 17, maxWidth: 480, margin: '0 auto' }}>
            Six specialized AI agents work in concert to handle every aspect of your journey.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 24 }}>
          {FEATURES.map(f => (
            <div key={f.title} className="card" style={{ padding: 28, transition: 'all 0.25s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-lg)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-sm)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
              <div style={{ width: 56, height: 56, borderRadius: 16, background: f.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>{f.icon}</div>
              <h3 style={{ fontWeight: 700, fontSize: 17, marginBottom: 10 }}>{f.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
