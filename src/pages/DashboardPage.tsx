import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Zap, LayoutDashboard, BookMarked, Settings, Bell, Plus, ChevronRight, MoreHorizontal, MapPin, Mic, Trash2 } from 'lucide-react'
import { clearTripHistory, getTripHistory, deleteTrip } from '../services/travelApi'
import type { TravelResponse } from '../services/travelApi'
import { supabase } from '../lib/supabase'
import ThemeSettingsModal from '../components/ThemeSettingsModal'
import ProfileSettingsModal from '../components/ProfileSettingsModal'
import WorkflowSettingsModal from '../components/WorkflowSettingsModal'

const NAV = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', active: true },
  { icon: BookMarked, label: 'Trips', path: '/itinerary' },
]
const SET = [
  { icon: Settings, label: 'Preferences' },
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const [history, setHistory] = useState<TravelResponse[]>([])
  const [authName, setAuthName] = useState('Traveler')
  const [isInitializing, setIsInitializing] = useState(true)
  const [activeModal, setActiveModal] = useState<'theme' | 'profile' | 'workflow' | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [interimQuery, setInterimQuery] = useState('')

  const initials = authName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
  const recentBudget = localStorage.getItem('recent_budget') || '0'

  const fetchTripsFromSupabase = async (userEmail: string) => {
    try {
      const { data, error } = await supabase
        .from('itineraries')
        .select('*')
        .eq('user_email', userEmail)
        .order('created_at', { ascending: false })

      if (error || !data) {
        console.error('Error fetching trips:', error)
        return getTripHistory()
      }
      // Preserve the Supabase row ID so we can delete by it later
      return data.map((row: any) => ({
        ...row.plan,
        _supabaseRowId: row.id,
        _tripKey: row.id || row.plan?.tripId || `idx_${Date.now()}_${Math.random()}`,
      } as TravelResponse))
    } catch {
      return getTripHistory()
    }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate('/login', { state: { from: '/dashboard' } })
      } else {
        const name = session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'Traveler'
        setAuthName(name)
        fetchTripsFromSupabase(session.user.email || '').then(setHistory)
      }
      setIsInitializing(false)
    })

    // Apply theme on load
    const theme = localStorage.getItem('theme_preference')
    if (theme === 'dark' || theme === 'midnight' || theme === 'ocean' || theme === 'forest') {
      document.documentElement.setAttribute('data-theme', theme)
    } else if (theme === 'system') {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark')
      }
    }
  }, [navigate])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    clearTripHistory()
    localStorage.removeItem('recent_budget')
    navigate('/login')
  }

  const handleDeleteTrip = async (trip: any, e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    if (!window.confirm('Delete this trip? This cannot be undone.')) return

    const tripKey = trip._tripKey || trip._supabaseRowId || (trip as any).id || trip.tripId || ''
    const supabaseRowId = trip._supabaseRowId

    // Remove from Supabase by row ID (reliable)
    if (supabaseRowId) {
      try {
        await supabase.from('itineraries').delete().eq('id', supabaseRowId)
      } catch (err) {
        console.error('Supabase delete failed:', err)
      }
    }

    // Remove from localStorage
    const localTripId = (trip as any).id || trip.tripId || ''
    if (localTripId) {
      await deleteTrip(localTripId)
    }

    // Update UI state immediately
    setHistory(prev => {
      const idx = prev.indexOf(trip)
      if (idx >= 0) return [...prev.slice(0, idx), ...prev.slice(idx + 1)]
      // Fallback: filter by key
      return prev.filter(t => {
        const k = (t as any)._tripKey || (t as any)._supabaseRowId || (t as any).id || t.tripId
        return k !== tripKey
      })
    })
  }

  const handleClearAll = async () => {
    if (!window.confirm(`Delete all ${history.length} trips? This cannot be undone.`)) return
    // Clear Supabase
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        await supabase.from('itineraries').delete().eq('user_email', session.user.email)
      }
    } catch (err) {
      console.error('Supabase clear failed:', err)
    }
    // Clear localStorage
    clearTripHistory()
    setHistory([])
  }

  const handleVoiceSearch = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.')
      return
    }

    if (isListening) {
      setIsListening(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-IN'
    recognition.interimResults = true
    
    recognition.onstart = () => {
      setIsListening(true)
      setInterimQuery('')
    }
    recognition.onend = () => setIsListening(false)
    recognition.onerror = () => setIsListening(false)

    recognition.onresult = (event: any) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        } else {
          interimTranscript += event.results[i][0].transcript
        }
      }

      if (interimTranscript) {
        setInterimQuery(interimTranscript)
      }

      if (finalTranscript) {
        setSearchQuery(finalTranscript)
        setInterimQuery('')
        setIsListening(false)
        navigate('/plan', { state: { initialPrompt: finalTranscript } })
      }
    }

    recognition.start()
  }

  if (isInitializing) {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)' }}>
      <aside className="glass" style={{ width: 260, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', padding: '32px 0', flexShrink: 0, zIndex: 10 }}>
        <div style={{ padding: '0 24px 32px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 12, background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 15px rgba(0,229,255,0.3)' }}><Zap size={18} color="white" /></div>
          <span style={{ fontWeight: 800, fontSize: 20, letterSpacing: '-0.5px', fontFamily: "'Outfit', sans-serif" }}>OrchTravel<span className="text-gradient">AI</span></span>
        </div>

        <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase', padding: '0 24px', marginBottom: 8 }}>Platform</p>
        {NAV.map(n => (
          <button key={n.label} onClick={() => n.path && navigate(n.path)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 24px', margin: '2px 12px', borderRadius: 12, border: 'none', width: 'calc(100% - 24px)', background: n.active ? 'rgba(0,229,255,0.1)' : 'transparent', color: n.active ? 'var(--cyan)' : 'var(--text-secondary)', fontWeight: n.active ? 700 : 500, fontSize: 14, cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', boxShadow: n.active ? 'inset 3px 0 0 var(--cyan)' : 'none' }}>
            <n.icon size={18} /> {n.label}
          </button>
        ))}

        <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '1px', textTransform: 'uppercase', padding: '16px 20px 4px', marginTop: 8 }}>Settings</p>
        {SET.map(n => (
          <button 
            key={n.label} 
            onClick={() => n.label === 'Preferences' ? setActiveModal('theme') : null}
            style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', margin: '1px 12px', borderRadius: 10, border: 'none', width: 'calc(100% - 24px)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 500, fontSize: 14, cursor: 'pointer', textAlign: 'left' }}
          >
            <n.icon size={18} /> {n.label}
          </button>
        ))}
        <button 
          onClick={() => setActiveModal('workflow')}
          style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', margin: '1px 12px', borderRadius: 10, border: 'none', width: 'calc(100% - 24px)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 500, fontSize: 14, cursor: 'pointer', textAlign: 'left' }}
        >
          <Zap size={18} /> n8n Workflow
        </button>

        <div onClick={() => setActiveModal('profile')} style={{ cursor: 'pointer', marginTop: 'auto', padding: '20px 24px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(255,255,255,0.02)', transition: 'background 0.2s' }}>
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: 'white', boxShadow: '0 4px 10px rgba(0,229,255,0.3)' }}>{initials}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'white' }}>{authName}</div>
            <div style={{ fontSize: 12, color: 'var(--cyan)', fontWeight: 600 }}>Pro Plan</div>
          </div>
          <MoreHorizontal size={18} style={{ color: 'var(--text-muted)' }} />
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <header className="glass" style={{ borderBottom: '1px solid var(--border)', padding: '0 40px', height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, position: 'relative', zIndex: 5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, maxWidth: 540, background: 'rgba(255,255,255,0.03)', padding: '8px 16px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', transition: 'all 0.2s', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)' }}>
            <span style={{ color: 'var(--text-muted)', fontSize: 16 }}>🔍</span>
            <input 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchQuery.trim() && navigate('/plan', { state: { initialPrompt: searchQuery } })}
              placeholder="Ask your agents to plan a trip..." 
              style={{ border: 'none', background: 'transparent', width: '100%', fontSize: 14, outline: 'none', color: 'var(--text-primary)', padding: '8px 0' }}
            />
            <button 
              onClick={handleVoiceSearch}
              style={{ background: 'none', border: 'none', display: 'flex', color: isListening ? '#EF4444' : 'var(--text-muted)', cursor: 'pointer', padding: 4 }}
            >
              <div className={isListening ? 'pulse-voice' : ''}>
                <Mic size={16} />
              </div>
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <button style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: 8, cursor: 'pointer', position: 'relative', display: 'flex' }}>
              <Bell size={20} style={{ color: 'var(--text-secondary)' }} />
              <span style={{ position: 'absolute', top: -2, right: -2, width: 10, height: 10, background: 'var(--orange)', borderRadius: '50%', border: '2px solid var(--bg)' }} />
            </button>
            <Link to="/plan" style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--grad-primary)', color: 'white', padding: '10px 22px', borderRadius: 12, fontSize: 14, fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 15px rgba(0,229,255,0.3)', transition: 'transform 0.2s' }}>
              <Plus size={18} /> New Trip
            </Link>
          </div>
        </header>

        <main style={{ flex: 1, overflowY: 'auto', padding: '40px 60px' }}>
          <div className="fade-in" style={{ marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <h1 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-1px', marginBottom: 8, fontFamily: "'Outfit', sans-serif" }}>Welcome back, <span className="text-gradient">{authName.split(' ')[0]}</span></h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: 16, fontWeight: 500 }}>Your AI agents are monitoring {history.length} trip{history.length !== 1 ? 's' : ''} for you.</p>
            </div>
            {history.length > 0 && (
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <button onClick={handleClearAll} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '6px 14px', fontSize: 12, fontWeight: 700, color: '#EF4444', cursor: 'pointer', transition: 'all 0.2s' }}>
                  <Trash2 size={13} /> Clear All
                </button>
                <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: 12, fontWeight: 700, cursor: 'pointer', paddingBottom: 4, letterSpacing: '0.5px' }}>
                  SIGN OUT
                </button>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20, marginBottom: 28 }}>
            {[
              { lbl: 'RECENT TRIP BUDGET', val: recentBudget ? `₹${recentBudget}` : 'N/A', sub: history.length > 0 ? 'PLANNED' : '-', c: '#059669' },
              { lbl: 'ACTIVE TRIPS', val: history.length.toString(), sub: history.length > 0 ? 'ON TRACK' : '-', c: '#059669' },
              { lbl: 'PENDING ACTIONS', val: '0', sub: 'CLEAN', c: '#2563EB' },
            ].map((s, i) => (
              <div key={s.lbl} className="card glass-panel fade-in" style={{ padding: '24px 28px', animationDelay: `${i * 0.1}s` }}>
                <div className="label-caption" style={{ marginBottom: 16 }}>{s.lbl}</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: 32, fontWeight: 800, color: 'white', fontFamily: "'Outfit', sans-serif" }}>{s.val}</div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: s.c, background: `${s.c}20`, padding: '6px 10px', borderRadius: 8, letterSpacing: '0.5px', border: `1px solid ${s.c}40` }}>{s.sub}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {history.length > 0 ? history.map((trip, idx) => {
              const itin = trip.itinerary
              const dest = itin?.destination ? (Array.isArray(itin.destination) ? itin.destination.join(', ') : itin.destination) : 'Your Trip'
              return (
              <div key={(trip as any).id || trip.tripId || idx} className="card glass-panel fade-in" style={{ padding: 32, animationDelay: `${0.2 + (idx * 0.1)}s` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
                  <div>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 6, padding: '4px 10px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12 }}>
                      <span className="live-dot" style={{ width: 6, height: 6 }} /> {itin?.status || 'Generated'}
                    </span>
                    <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>✈️ {dest}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500, marginTop: 4 }}>
                      {itin?.startDate && itin?.endDate ? `${itin.startDate} → ${itin.endDate} · ` : ''}
                      {itin?.days?.length || '?'} days · {itin?.groupSize || 1} travelers
                      {trip.generatedAt ? ` · ${new Date(trip.generatedAt).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      onClick={(e) => handleDeleteTrip(trip, e)}
                      title="Delete trip"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 32, height: 32, borderRadius: 8, border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.06)', color: '#EF4444', cursor: 'pointer', transition: 'all 0.2s', flexShrink: 0 }}
                    >
                      <Trash2 size={14} />
                    </button>
                    <ChevronRight size={18} style={{ color: 'var(--text-muted)' }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 24, marginBottom: 24 }}>
                  {[
                    { lbl: 'BUDGET', val: itin?.totalBudget ? `${itin.currency || '₹'}${itin.totalBudget.toLocaleString()}` : 'N/A', c: 'var(--green)' },
                    { lbl: 'CONFIDENCE', val: `${itin?.confidenceScore || trip.confidenceScore || '?'}%`, c: 'var(--cyan)' },
                    { lbl: 'STYLE', val: itin?.travelStyle || 'Standard', c: 'var(--purple)' },
                    { lbl: 'DELIVERY', val: [trip.emailSent && '📧', trip.pdfUrl && '📄', trip.audioAvailable && '🔊'].filter(Boolean).join(' ') || 'Chat', c: 'var(--orange)' },
                  ].map(m => (
                    <div key={m.lbl}>
                      <div className="label-caption" style={{ marginBottom: 6 }}>{m.lbl}</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: m.c }}>{m.val}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 16 }}>
                  <Link 
                    to="/itinerary" 
                    state={{ view: 'detail', itinerary: trip }} 
                    style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'rgba(255,255,255,0.05)', color: 'var(--cyan)', padding: '12px 24px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none', border: '1px solid rgba(0,229,255,0.2)', transition: 'all 0.2s', backdropFilter: 'blur(10px)' }}
                  >
                    <BookMarked size={18} /> View Details
                  </Link>
                  {trip.googleMapsLink && (
                    <a href={trip.googleMapsLink} target="_blank" rel="noreferrer" style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--grad-primary)', color: 'white', padding: '12px 24px', borderRadius: 12, fontSize: 15, fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 15px rgba(0,229,255,0.3)', transition: 'transform 0.2s' }}>
                      <MapPin size={18} /> Google Maps
                    </a>
                  )}
                </div>
              </div>
            )}) : (
              <div className="card glass-panel fade-in animate-float" style={{ padding: 60, textAlign: 'center' }}>
                <div style={{ fontSize: 56, marginBottom: 20 }}>🌍</div>
                <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16, fontFamily: "'Outfit', sans-serif" }}>Ready for your next adventure?</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 16, marginBottom: 32, maxWidth: 480, margin: '0 auto 32px', lineHeight: 1.6 }}>
                  You have no active trips. Ask our AI agents to plan a completely customized itinerary for you or choose a popular suggestion below.
                </p>
                <Link to="/plan" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, background: 'var(--grad-primary)', color: 'white', padding: '14px 28px', borderRadius: 14, fontSize: 16, fontWeight: 700, textDecoration: 'none', boxShadow: '0 8px 25px rgba(0,229,255,0.4)', transition: 'transform 0.2s' }}>
                  <Plus size={20} /> Plan a New Trip
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>

      {activeModal === 'theme' && <ThemeSettingsModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'profile' && <ProfileSettingsModal onClose={() => setActiveModal(null)} onUpdate={setAuthName} />}
      {activeModal === 'workflow' && <WorkflowSettingsModal onClose={() => setActiveModal(null)} />}

      {/* Listening Overlay */}
      {isListening && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.8)', backdropFilter: 'blur(16px)', zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
          <div className="pulse-voice" style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 32 }}>
            <Mic size={40} color="#EF4444" />
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 300, marginBottom: 16, letterSpacing: '1px' }}>Listening...</h2>
          <p style={{ fontSize: 32, fontWeight: 700, textAlign: 'center', maxWidth: '80%', background: 'linear-gradient(to right, #fff, #94A3B8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', minHeight: 40 }}>
            {interimQuery || "Say a destination like 'Paris for 5 days'"}
          </p>
          <button onClick={() => setIsListening(false)} style={{ marginTop: 40, padding: '10px 24px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.2)', background: 'transparent', color: 'white', cursor: 'pointer', transition: 'all 0.2s' }}>
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
