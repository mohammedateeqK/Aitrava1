import { Mic } from 'lucide-react'

export default function VoiceSection() {
  return (
    <section style={{ padding: '80px 0', background: 'var(--bg)' }}>
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 64, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#ECFEFF', color: 'var(--cyan)', border: '1px solid #A5F3FC', borderRadius: 999, padding: '6px 16px', fontSize: 13, fontWeight: 600, marginBottom: 20 }}>
              <Mic size={14} /> Voice &amp; Multilingual
            </div>
            <h2 style={{ fontSize: 44, fontWeight: 900, letterSpacing: '-1.5px', lineHeight: 1.1, marginBottom: 20 }}>
              Just Say Where<br />to Go.
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 17, lineHeight: 1.7, marginBottom: 32 }}>
              Speak naturally in your native language. Our AI detects emotional
              tone and context to create the perfect trip, fluently in over 40 languages.
            </p>
            <div style={{ display: 'flex', gap: 32 }}>
              {[['40+', 'Languages'], ['99%', 'Accuracy'], ['2s', 'Response']].map(([v, l]) => (
                <div key={l}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--cyan)' }}>{v}</div>
                  <div style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 24, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ background: 'var(--navy)', color: 'white', borderRadius: '16px 16px 4px 16px', padding: '12px 16px', maxWidth: '85%', fontSize: 14, lineHeight: 1.5 }}>
                  "I want a romantic weekend in Udaipur, under ₹40,000, focused on heritage and lakeside dining."
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,var(--cyan),var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 18 }}>🤖</div>
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '4px 16px 16px 16px', padding: '12px 16px', fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                  "I've found 3 itineraries for Udaipur matching your budget. Would you like to prioritize rooftop dining or boat rides on Lake Pichola?"
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
