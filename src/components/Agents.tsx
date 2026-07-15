const AGENTS = [
  { name: 'Orchestrator', em: '🎯', color: '#06B6D4', bg: '#ECFEFF', desc: 'Master coordinator that routes tasks between all specialized agents.' },
  { name: 'Flight Agent', em: '✈️', color: '#8B5CF6', bg: '#F5F3FF', desc: 'Searches and books optimal flights based on budget and schedule.' },
  { name: 'Hotel Agent', em: '🏨', color: '#F97316', bg: '#FFF7ED', desc: 'Finds and books accommodations matching your style and budget.' },
  { name: 'Budget Agent', em: '💰', color: '#10B981', bg: '#ECFDF5', desc: 'Tracks spending, finds deals, and keeps your trip within budget.' },
  { name: 'Safety Advisor', em: '🛡️', color: '#EF4444', bg: '#FEF2F2', desc: 'Monitors travel conditions and provides real-time safety alerts.' },
  { name: 'Local Discovery', em: '🗺️', color: '#F59E0B', bg: '#FFFBEB', desc: 'Uncovers hidden gems, local restaurants, and authentic experiences.' },
]

export default function Agents() {
  return (
    <section id="agents" style={{ padding: '80px 0', background: 'var(--bg)' }}>
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#F5F3FF', color: '#8B5CF6', border: '1px solid #DDD6FE', borderRadius: 999, padding: '6px 16px', fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
            🤖 AI Agents
          </div>
          <h2 style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-1px', marginBottom: 16 }}>
            6 Agents,{' '}
            <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>1 Perfect Trip</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 17, maxWidth: 480, margin: '0 auto' }}>
            Each agent is a specialist. Together, they form an unstoppable travel planning team.
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }}>
          {AGENTS.map(a => (
            <div key={a.name} className="card" style={{ padding: 28, transition: 'all 0.25s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-lg)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.boxShadow = 'var(--shadow-sm)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div style={{ width: 52, height: 52, borderRadius: 14, background: a.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>{a.em}</div>
                <span style={{ fontWeight: 700, fontSize: 16 }}>{a.name}</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.65 }}>{a.desc}</p>
              <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="live-dot" style={{ width: 6, height: 6 }} />
                <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>Active</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
