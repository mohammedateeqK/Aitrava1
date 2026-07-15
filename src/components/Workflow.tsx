const STEPS = [
  { num: '01', title: 'User Input', desc: 'Tell us your destination, budget, dates, and preferences in natural language.', color: '#06B6D4' },
  { num: '02', title: 'Node-Orchestrator', desc: 'Our master AI orchestrator receives your request and dispatches specialized agents.', color: '#8B5CF6' },
  { num: '03', title: 'Multi-Agent Collaboration', desc: 'Six specialized agents work in parallel — Flight, Hotel, Budget, Itinerary, Safety & Local Discovery.', color: '#F97316' },
  { num: '04', title: 'Real-Time Integration', desc: 'Agents pull live data from airlines, hotels, weather APIs, and travel databases.', color: '#10B981' },
  { num: '05', title: 'Personalized Output', desc: 'Receive a fully optimized itinerary, budget breakdown, and booking recommendations.', color: '#06B6D4' },
]

export default function Workflow() {
  return (
    <section id="how-it-works" style={{ padding: '80px 0', background: 'white' }}>
      <div className="container">
        <div style={{ textAlign: 'center', marginBottom: 56 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#ECFEFF', color: 'var(--cyan)', border: '1px solid #A5F3FC', borderRadius: 999, padding: '6px 16px', fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
            ⚙️ How It Works
          </div>
          <h2 style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-1px', marginBottom: 16 }}>
            From Idea to Itinerary{' '}
            <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>in Seconds</span>
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 17, maxWidth: 480, margin: '0 auto' }}>
            Our multi-agent orchestration pipeline handles everything automatically.
          </p>
        </div>

        <div style={{ maxWidth: 640, margin: '0 auto', position: 'relative' }}>
          <div style={{ position: 'absolute', left: 31, top: 32, bottom: 32, width: 2, background: 'linear-gradient(to bottom,var(--cyan),var(--purple))', borderRadius: 1 }} />
          {STEPS.map((s, i) => (
            <div key={s.num} style={{ display: 'flex', gap: 24, marginBottom: i < STEPS.length - 1 ? 28 : 0 }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'white', border: `3px solid ${s.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: s.color, flexShrink: 0, boxShadow: `0 0 0 4px white, 0 4px 12px ${s.color}33` }}>{s.num}</div>
              <div className="card" style={{ flex: 1, padding: '20px 24px', marginTop: 8 }}>
                <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>{s.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
