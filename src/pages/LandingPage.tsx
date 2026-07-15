import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Zap, Globe, IndianRupee, CalendarDays, Mic, ArrowRight, Moon, Shield, Compass, Database, Mail, MapPin, Clock, Star, ChevronRight, Sparkles, Brain, Plane, Hotel, DollarSign, Cloud } from 'lucide-react'

const TAGS = ['Adventure', 'Culture', 'Shopping', 'Wellness', 'Beach', 'Family', 'Luxury', 'Food & Wine']

const FEATURES = [
  { icon: <Brain size={24} />, color: '#8B5CF6', bg: 'var(--accent-purple-bg)', title: 'Multi-Agent AI', desc: 'Supervisor agent coordinates 9 specialist tools for comprehensive planning.' },
  { icon: <Mic size={24} />, color: '#EF4444', bg: 'var(--accent-red-bg)', title: 'Voice Assistant', desc: 'Speak naturally — Whisper STT converts voice to structured travel queries.' },
  { icon: <DollarSign size={24} />, color: '#10B981', bg: 'var(--accent-green-bg)', title: 'Budget-First Planning', desc: 'Strict budget allocation with real-time feasibility checks across categories.' },
  { icon: <MapPin size={24} />, color: '#06B6D4', bg: 'var(--accent-cyan-bg)', title: 'Google Maps Routes', desc: 'Day-wise routes with rush-hour detection and live traffic data.' },
  { icon: <Shield size={24} />, color: '#F97316', bg: 'var(--accent-orange-bg)', title: 'Safety Advisories', desc: 'Real-time safety scores, emergency contacts, and travel insurance guidance.' },
  { icon: <Cloud size={24} />, color: '#3B82F6', bg: 'var(--accent-blue-bg)', title: 'Weather Replanning', desc: 'Cron-based weather monitoring auto-replans outdoor activities when rain forecast.' },
  { icon: <Database size={24} />, color: '#8B5CF6', bg: 'var(--accent-purple-bg)', title: 'RAG Knowledge', desc: 'PGVector-powered retrieval of destination-specific travel knowledge.' },
  { icon: <Mail size={24} />, color: '#EC4899', bg: 'var(--accent-pink-bg)', title: 'Full Delivery Pipeline', desc: 'HTML email + PDF attachment + MP3 audio briefing + Google Calendar sync.' },
]

const AGENTS = [
  { emoji: '🎯', name: 'Supervisor', desc: 'Orchestrates all agents', color: '#06B6D4' },
  { emoji: '🌤️', name: 'Weather', desc: '5-day forecast engine', color: '#3B82F6' },
  { emoji: '💰', name: 'Budget', desc: 'Smart cost allocation', color: '#10B981' },
  { emoji: '🏨', name: 'Hotels', desc: 'Google Places search', color: '#F97316' },
  { emoji: '🗺️', name: 'Routes', desc: 'Distance Matrix API', color: '#8B5CF6' },
  { emoji: '🛡️', name: 'Safety', desc: 'Risk assessment', color: '#EF4444' },
  { emoji: '📖', name: 'Wikipedia', desc: 'Cultural guide', color: '#EC4899' },
  { emoji: '💱', name: 'Currency', desc: 'Live exchange rates', color: '#14B8A6' },
  { emoji: '🔍', name: 'Reddit', desc: 'Sentiment analysis', color: '#F59E0B' },
]

const WORKFLOW_STEPS = [
  { num: '01', title: 'You Speak or Type', desc: 'Natural language input via chat or voice', icon: '🎤' },
  { num: '02', title: 'AI Orchestration', desc: '9 specialist tools called in sequence', icon: '🧠' },
  { num: '03', title: 'Quality Judge', desc: 'Gemini scores the plan — retries if < 7/10', icon: '⚖️' },
  { num: '04', title: 'Multi-Channel Delivery', desc: 'Email + PDF + Audio + Calendar events', icon: '📦' },
]

export default function LandingPage() {
  const navigate = useNavigate()
  const [activeTags, setActiveTags] = useState<string[]>(['Adventure'])
  const toggle = (t: string) => setActiveTags(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t])

  // Apply dark theme by default on landing page
  useEffect(() => {
    const saved = localStorage.getItem('theme_preference')
    if (!saved || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark')
    }
  }, [])

  const toggleTheme = () => {
    const has = document.documentElement.getAttribute('data-theme') === 'dark'
    if (has) { document.documentElement.removeAttribute('data-theme'); localStorage.setItem('theme_preference', 'light') }
    else { document.documentElement.setAttribute('data-theme', 'dark'); localStorage.setItem('theme_preference', 'dark') }
  }

  const goToPlan = () => {
    navigate('/login', { state: { from: '/plan' } })
  }

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text-primary)', minHeight: '100vh' }}>
      {/* ── Navbar ── */}
      <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, background: 'var(--nav-bg)', backdropFilter: 'blur(16px)', borderBottom: '1px solid var(--border)' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg, var(--cyan), var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Zap size={18} color="white" /></div>
            <span style={{ fontWeight: 800, fontSize: 18 }}>OrchTravel<span style={{ color: 'var(--cyan)' }}>AI</span></span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            {['Features', 'Agents', 'Workflow'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)', transition: 'color 0.2s' }}>{item}</a>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button onClick={toggleTheme} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex' }}><Moon size={18} /></button>
            <Link to="/login" style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-secondary)' }}>Log in</Link>
            <Link to="/signup" style={{ background: 'var(--cyan)', color: 'white', padding: '8px 18px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>Start Planning</Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ paddingTop: 130, paddingBottom: 80, minHeight: '94vh', display: 'flex', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Animated gradient blobs */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
          <div style={{ position: 'absolute', top: '-15%', left: '-10%', width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.18) 0%, transparent 70%)', animation: 'float 8s ease-in-out infinite' }} />
          <div style={{ position: 'absolute', bottom: '-20%', right: '-10%', width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.15) 0%, transparent 70%)', animation: 'float 10s ease-in-out infinite reverse' }} />
          <div style={{ position: 'absolute', top: '40%', left: '50%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)', transform: 'translateX(-50%)', animation: 'float 12s ease-in-out infinite' }} />
        </div>

        <div className="container" style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)', borderRadius: 999, padding: '7px 18px', marginBottom: 32, fontSize: 13, fontWeight: 600, color: 'var(--cyan)', backdropFilter: 'blur(8px)' }}>
            <span className="live-dot" /> 30 AI Features · n8n Orchestrated · Live
          </div>

          <h1 style={{ fontSize: 'clamp(40px,6.5vw,80px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-3px', marginBottom: 28 }}>
            Plan Your Entire Trip<br />
            <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>with AI Agents</span>
          </h1>

          <p style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto 48px', lineHeight: 1.75 }}>
            9 specialist AI tools orchestrated by a Supervisor Agent — fetching real flights, hotels, weather, maps, and cultural insights. Delivered via email, PDF, audio, and Google Calendar.
          </p>

          {/* Search Card — glassmorphism */}
          <div style={{ maxWidth: 720, margin: '0 auto', padding: '28px 28px 24px', textAlign: 'left', background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 24, boxShadow: '0 24px 60px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                { icon: <Globe size={16} style={{ color: 'var(--cyan)' }} />, ph: 'Where do you want to go?' },
                { icon: <IndianRupee size={16} style={{ color: 'var(--green)' }} />, ph: 'Budget' },
                { icon: <CalendarDays size={16} style={{ color: 'var(--orange)' }} />, ph: 'Dates' },
              ].map((f, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '12px 14px', transition: 'border-color 0.2s' }}>
                  {f.icon}
                  <input placeholder={f.ph} style={{ border: 'none', background: 'transparent', fontSize: 13, width: '100%', color: 'var(--text-primary)' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
              {TAGS.map(t => (
                <button key={t} onClick={() => toggle(t)} style={{ padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', border: activeTags.includes(t) ? '1.5px solid var(--cyan)' : '1px solid rgba(255,255,255,0.12)', background: activeTags.includes(t) ? 'rgba(6,182,212,0.15)' : 'rgba(255,255,255,0.04)', color: activeTags.includes(t) ? 'var(--cyan)' : 'var(--text-secondary)' }}>
                  {t}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={goToPlan} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'linear-gradient(135deg,var(--cyan),var(--purple))', color: 'white', padding: '14px', borderRadius: 14, fontSize: 15, fontWeight: 700, border: 'none', cursor: 'pointer', boxShadow: '0 8px 24px rgba(6,182,212,0.35)', transition: 'transform 0.2s, box-shadow 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 12px 32px rgba(6,182,212,0.5)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(6,182,212,0.35)' }}>
                <Sparkles size={18} /> Start Planning <ArrowRight size={18} />
              </button>
              <button onClick={goToPlan} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.1)', color: 'var(--text-primary)', padding: '14px 24px', borderRadius: 14, fontSize: 15, fontWeight: 600, border: '1px solid rgba(255,255,255,0.15)', cursor: 'pointer', transition: 'background 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.18)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)' }}>
                <Mic size={18} /> Voice
              </button>
            </div>
          </div>

          {/* Stats */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 48, marginTop: 56 }}>
            {[
              { val: '30', label: 'Features' },
              { val: '9', label: 'AI Tools' },
              { val: '4', label: 'Delivery Channels' },
              { val: '<60s', label: 'Plan Generation' },
            ].map(s => (
              <div key={s.label} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 32, fontWeight: 900, background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-1px' }}>{s.val}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" style={{ padding: '88px 0', background: 'var(--bg-white)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: '50%', left: '50%', width: 800, height: 800, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.05) 0%, transparent 70%)', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 52 }}>
            <h2 style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-1px', marginBottom: 14 }}>
              Everything You Need to <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Travel Smarter</span>
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 500, margin: '0 auto' }}>
              30 features powered by Gemini 2.0, n8n workflows, and real-time APIs.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 20, position: 'relative', zIndex: 1 }}>
            {FEATURES.map(f => (
              <div key={f.title} className="card" style={{ padding: 24, transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)', cursor: 'default', borderLeft: `3px solid ${f.color}`, position: 'relative', overflow: 'hidden' }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = `0 12px 32px ${f.color}22, var(--shadow-lg)`; e.currentTarget.style.transform = 'translateY(-6px)' }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; e.currentTarget.style.transform = 'translateY(0)' }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: f.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, color: f.color }}>{f.icon}</div>
                <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{f.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AI Agents ── */}
      <section id="agents" style={{ padding: '80px 0', background: 'var(--bg)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <h2 style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-1px', marginBottom: 14 }}>
              <span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>9 Specialist</span> AI Tools
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 500, margin: '0 auto' }}>
              Each tool is an HTTP request or code node inside the n8n Supervisor Agent.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, maxWidth: 840, margin: '0 auto' }}>
            {AGENTS.map(a => (
              <div key={a.name} className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14, transition: 'all 0.25s', cursor: 'default' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = a.color; e.currentTarget.style.transform = 'translateY(-3px)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.transform = '' }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: `${a.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{a.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: a.color }}>{a.name} Tool</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{a.desc}</div>
                </div>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: a.color, display: 'inline-block', flexShrink: 0, boxShadow: `0 0 8px ${a.color}` }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Workflow ── */}
      <section id="workflow" style={{ padding: '80px 0', background: 'var(--bg-white)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <h2 style={{ fontSize: 38, fontWeight: 800, letterSpacing: '-1px', marginBottom: 14 }}>How It Works</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 500, margin: '0 auto' }}>From your request to a complete multi-channel itinerary delivery.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 20, maxWidth: 900, margin: '0 auto' }}>
            {WORKFLOW_STEPS.map((s, i) => (
              <div key={s.num} className="card" style={{ padding: 24, textAlign: 'center', position: 'relative' }}>
                <div style={{ fontSize: 36, marginBottom: 12 }}>{s.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--cyan)', letterSpacing: '1px', marginBottom: 8 }}>STEP {s.num}</div>
                <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{s.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{s.desc}</p>
                {i < 3 && <div style={{ position: 'absolute', right: -14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 18 }}>→</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding: '100px 0', position: 'relative', overflow: 'hidden', textAlign: 'center' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, #020617 0%, #0F172A 50%, #1a0533 100%)', zIndex: 0 }} />
        <div style={{ position: 'absolute', top: '50%', left: '30%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '50%', left: '70%', width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)', transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: 999, padding: '6px 16px', fontSize: 12, fontWeight: 700, color: 'var(--purple)', marginBottom: 24, letterSpacing: '0.5px', textTransform: 'uppercase' }}>✨ Powered by Gemini 2.0 Flash</div>
          <h2 style={{ fontSize: 'clamp(32px,4vw,52px)', fontWeight: 900, color: 'white', letterSpacing: '-1.5px', marginBottom: 20, lineHeight: 1.1 }}>Ready to Plan Your<br /><span style={{ background: 'linear-gradient(135deg,var(--cyan),var(--purple))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Next Adventure?</span></h2>
          <p style={{ fontSize: 17, color: '#94A3B8', maxWidth: 520, margin: '0 auto 40px', lineHeight: 1.7 }}>Join OrchTravelAI and let 9 AI agents build your perfect itinerary in under 60 seconds.</p>
          <button onClick={goToPlan} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'linear-gradient(135deg,var(--cyan),var(--purple))', color: 'white', padding: '16px 40px', borderRadius: 16, fontSize: 17, fontWeight: 700, border: 'none', cursor: 'pointer', boxShadow: '0 8px 32px rgba(6,182,212,0.4)', transition: 'transform 0.2s, box-shadow 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 16px 48px rgba(6,182,212,0.5)' }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 32px rgba(6,182,212,0.4)' }}>
            <Sparkles size={20} /> Start Planning Free <ArrowRight size={18} />
          </button>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ padding: '40px 0', borderTop: '1px solid var(--border)', background: 'var(--bg)' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,var(--cyan),var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Zap size={14} color="white" /></div>
            <span style={{ fontWeight: 700, fontSize: 14 }}>OrchTravel<span style={{ color: 'var(--cyan)' }}>AI</span></span>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>© 2026 OrchTravelAI · n8n + Gemini 2.0 · All rights reserved</p>
        </div>
      </footer>
    </div>
  )
}
