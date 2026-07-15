import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, RefreshCw, Zap, MapPin, Calendar, Shield, DollarSign, Thermometer, Utensils, ExternalLink, ChevronDown, ChevronUp, Sparkles, Plane, X } from 'lucide-react'
import { getStoredItinerary, triggerCalendarSync, startPriceWatch } from '../services/travelApi'
import type { TravelResponse, DayPlan, Activity } from '../services/travelApi'

// ── Activity Card ─────────────────────────────────────────────────────────────
function ActivityCard({ act, currency }: { act: Activity; currency: string }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div style={{ display: 'flex', gap: 14, marginBottom: 12 }}>
      {/* Time column */}
      <div style={{ width: 52, flexShrink: 0, textAlign: 'right', paddingTop: 10 }}>
        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
          {act.startTime ? (() => {
            const s = String(act.startTime).trim()
            if (/^\d{1,2}:\d{2}\s*(AM|PM)?$/i.test(s)) return s
            if (/^\d{1,2}:\d{2}$/.test(s)) { const [h,m]=s.split(':').map(Number); return `${h%12||12}:${String(m).padStart(2,'0')} ${h>=12?'PM':'AM'}` }
            try { const d=new Date(s); if(!isNaN(d.getTime())) return d.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}); } catch{}
            return s
          })() : ''}
        </span>
      </div>

      {/* Timeline dot + line */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--grad-primary)', flexShrink: 0, marginTop: 12, boxShadow: '0 0 8px rgba(6,182,212,0.5)' }} />
        <div style={{ width: 2, flex: 1, background: 'var(--border)', marginTop: 4 }} />
      </div>

      {/* Card */}
      <div className="card" style={{ flex: 1, padding: '14px 18px', marginBottom: 4, transition: 'box-shadow 0.2s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{act.name}</div>
            {act.type && <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--cyan)', background: 'rgba(6,182,212,0.1)', padding: '2px 8px', borderRadius: 999 }}>{act.type}</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {act.cost !== undefined && (
              <span style={{ fontSize: 13, fontWeight: 700, color: act.cost === 0 ? 'var(--green)' : 'var(--text-primary)' }}>
                {act.cost === 0 ? 'Free' : `${currency}${act.cost.toLocaleString()}`}
              </span>
            )}
            {(act.description || act.localGuide?.summary) && (
              <button onClick={() => setExpanded(e => !e)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 2 }}>
                {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            )}
          </div>
        </div>

        {act.address && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            <MapPin size={11} />
            <span>{act.address}</span>
            {act.googleMapsLink && (
              <a href={act.googleMapsLink} target="_blank" rel="noreferrer"
                style={{ color: 'var(--cyan)', marginLeft: 4, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                <ExternalLink size={10} /> Map
              </a>
            )}
          </div>
        )}

        {expanded && (
          <div style={{ marginTop: 10, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            {(act.description || act.localGuide?.summary) && (
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 6 }}>
                📖 {act.description || act.localGuide?.summary}
              </p>
            )}
            {act.localGuide?.culturalTip && (
              <div style={{ fontSize: 12, padding: '8px 12px', background: 'var(--info-bg)', borderLeft: '3px solid var(--info-border)', borderRadius: '0 8px 8px 0', color: 'var(--warning-text)' }}>
                💡 {act.localGuide.culturalTip}
              </div>
            )}
            {act.transitToNext && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                🚗 Next stop: {act.transitToNext.travelMinutes} min
                {act.transitToNext.needsBuffer && <span style={{ color: '#F59E0B' }}> · Rush hour — add buffer</span>}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Day Card ──────────────────────────────────────────────────────────────────
function DayCard({ day, currency }: { day: DayPlan; currency: string }) {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ marginBottom: 32 }}>
      {/* Day header */}
      <button onClick={() => setOpen(o => !o)} style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: open ? 16 : 0 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 18, color: 'white', flexShrink: 0, boxShadow: '0 8px 20px rgba(6,182,212,0.3)' }}>
            D{day.dayNumber}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)' }}>{day.theme || `Day ${day.dayNumber}`}</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {day.date}
              {day.dailyCost ? ` · ${currency}${day.dailyCost.toLocaleString()}` : ''}
            </div>
          </div>
          {day.weather && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-secondary)', padding: '6px 14px', background: 'var(--input-bg)', borderRadius: 999, border: '1px solid var(--border)' }}>
              <Thermometer size={14} />
              {day.weather.tempC}°C · {day.weather.condition}
              {day.weather.rain && <span style={{ color: '#3B82F6', marginLeft: 4 }}>☔</span>}
            </div>
          )}
          <div style={{ color: 'var(--text-muted)' }}>
            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
        </div>
      </button>

      {open && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          {/* Hotel */}
          {day.hotel && (() => {
            const hotelMapQuery = encodeURIComponent((day.hotel.name || 'Hotel') + ', ' + (day.hotel.address || ''))
            const hotelMapLink = `https://www.google.com/maps/search/?api=1&query=${hotelMapQuery}`
            return (
            <div style={{ marginBottom: 14, padding: '12px 16px', background: 'var(--hotel-bg)', borderLeft: '4px solid var(--hotel-border)', borderRadius: '0 10px 10px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>🏨</span>
                <strong style={{ fontSize: 14 }}>{day.hotel.name}</strong>
                {day.hotel.rating && <span style={{ fontSize: 12, color: '#F59E0B' }}>⭐ {day.hotel.rating}</span>}
                {day.hotel.pricePerNight && <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto' }}>{currency}{day.hotel.pricePerNight}/night</span>}
              </div>
              {day.hotel.address && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                  📍 {day.hotel.address}
                  <a href={hotelMapLink} target="_blank" rel="noreferrer" style={{ color: 'var(--cyan)', fontSize: 11, fontWeight: 700, marginLeft: 4, textDecoration: 'none' }}>[Map]</a>
                </div>
              )}
              {day.hotel.bookingLink && <a href={day.hotel.bookingLink} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--cyan)', marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}><ExternalLink size={10} /> Book now</a>}
            </div>
            )
          })()}

          {/* Activities timeline */}
          {day.activities?.map((act, i) => (
            <ActivityCard key={i} act={act} currency={currency} />
          ))}

          {/* Meals */}
          {day.meals && day.meals.length > 0 && (
            <div style={{ marginLeft: 66, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {day.meals.map((m, i) => (
                <div key={i} style={{ fontSize: 13, padding: '8px 14px', background: 'var(--input-bg)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8, border: '1px solid var(--border)' }}>
                  <Utensils size={13} color="var(--orange)" />
                  <span style={{ fontWeight: 600 }}>{m.type}:</span>
                  <span>{m.restaurant}</span>
                  {m.cuisine && <span style={{ color: 'var(--text-muted)' }}>· {m.cuisine}</span>}
                  {m.estimatedCost && <span style={{ marginLeft: 'auto', color: 'var(--green)', fontWeight: 600 }}>{currency}{m.estimatedCost}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function ItineraryPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [data, setData] = useState<TravelResponse | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')
  const [activeTab, setActiveTab] = useState<'timeline' | 'html' | 'budget' | 'insights'>('timeline')
  const [showPriceWatch, setShowPriceWatch] = useState(false)
  const [priceWatchTarget, setPriceWatchTarget] = useState('')
  const [priceWatchStatus, setPriceWatchStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [priceWatchMsg, setPriceWatchMsg] = useState('')

  useEffect(() => {
    // Priority: navigation state > localStorage
    if (location.state?.itinerary) {
      setData(location.state.itinerary)
    } else {
      const stored = getStoredItinerary()
      if (stored) setData(stored)
    }
  }, [location])

  const itin = data?.itinerary
  const hasHtml = !!data?.itineraryHtml
  const hasDays = itin && Array.isArray(itin.days) && itin.days.length > 0
  const currency = itin?.currency || '₹'
  const dest = itin?.destination
    ? (Array.isArray(itin.destination) ? itin.destination.join(', ') : itin.destination)
    : 'Your Trip'

  // ── Normalize flight data ──
  const rawFlights = itin?.flightInfo || itin?.flights || (itin as any)?.flightDetails || (data as any)?.flightInfo || []
  const flightArr: any[] = Array.isArray(rawFlights) ? rawFlights : rawFlights ? [rawFlights] : []
  const validFlights = flightArr.filter((f: any) => {
    if (!f || typeof f !== 'object') return false
    const airline = (f.airline || '').toString()
    if (/no\s*(direct|flights|available)|consider\s*(train|bus|alternative)/i.test(airline)) return false
    const hasRoute = !!(f.departure || f.origin || f.departureAirport) && !!(f.arrival || f.destination || f.arrivalAirport)
    const hasPrice = !!(f.price || f.cost)
    const hasAirline = !!airline && airline !== 'N/A' && airline.length > 1
    return hasRoute || hasPrice || hasAirline
  })
  validFlights.forEach((f: any) => {
    if (!f.airline || f.airline === 'N/A') {
      const from = f.departure || f.origin || f.departureAirport || ''
      const to = f.arrival || f.destination || f.arrivalAirport || ''
      f.airline = from && to ? `${from} → ${to}` : 'Flight'
    }
  })
  const hasFlights = validFlights.length > 0

  const fmtTime = (t: any) => {
    if (!t) return ''
    const s = String(t).trim()
    if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(s)) return s
    if (/^\d{1,2}:\d{2}$/.test(s)) {
      const [hh, mm] = s.split(':').map(Number)
      const ampm = hh >= 12 ? 'PM' : 'AM'
      return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${ampm}`
    }
    try {
      const d = new Date(s)
      if (!isNaN(d.getTime())) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    } catch {}
    return s
  }

  const handleCalendarSync = async () => {
    if (!itin?.tripId || !itin?.userEmail) return
    setSyncing(true)
    try {
      await triggerCalendarSync(itin.tripId, itin.userEmail)
      setSyncMsg('✅ Calendar sync started! Check Google Calendar in ~30 seconds.')
    } catch {
      setSyncMsg('⚠️ Calendar sync failed. Please try again.')
    }
    setSyncing(false)
    setTimeout(() => setSyncMsg(''), 5000)
  }

  const handlePriceWatch = async () => {
    const target = parseInt(priceWatchTarget.replace(/[^0-9]/g, ''))
    if (!target || target <= 0) return
    const origin = itin?.destination?.[0] || ''
    const dest = Array.isArray(itin?.destination) ? itin.destination[itin.destination.length - 1] : ''
    const email = itin?.userEmail || data?.itinerary?.userEmail || ''
    if (!email) {
      setPriceWatchMsg('⚠️ No email found. Please generate an itinerary with your email first.')
      setPriceWatchStatus('error')
      return
    }
    setPriceWatchStatus('loading')
    try {
      const res = await startPriceWatch({
        origin,
        destination: dest || origin,
        date: itin?.startDate || new Date().toISOString().split('T')[0],
        targetPrice: target,
        currency: itin?.currency || 'INR',
        userEmail: email,
      })
      setPriceWatchMsg(`✅ ${res.message || 'Price watch activated! You will be emailed when the price drops.'}`)
      setPriceWatchStatus('success')
      setTimeout(() => { setShowPriceWatch(false); setPriceWatchStatus('idle'); setPriceWatchMsg('') }, 4000)
    } catch {
      setPriceWatchMsg('⚠️ Could not start price watch. Please try again.')
      setPriceWatchStatus('error')
    }
  }

  // No data fallback
  if (!data) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)', flexDirection: 'column', gap: 20 }}>
        <div style={{ fontSize: 64 }}>🌍</div>
        <h2 style={{ fontSize: 26, fontWeight: 800 }}>No itinerary yet</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Generate an AI itinerary on the Plan page first.</p>
        <Link to="/plan" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--grad-primary)', color: 'white', padding: '12px 28px', borderRadius: 12, fontWeight: 700 }}>
          <Sparkles size={16} /> Plan a Trip
        </Link>
      </div>
    )
  }

  const tabs = [
    { id: 'timeline', label: '📅 Day by Day', show: hasDays || hasFlights },
    { id: 'html', label: '🌐 HTML View', show: hasHtml },
    { id: 'budget', label: '💰 Budget', show: !!itin?.budgetSummary },
    { id: 'insights', label: '🔍 Insights', show: !!itin?.localInsights },
  ].filter(t => t.show) as { id: typeof activeTab; label: string }[]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg)' }}>

      {/* Header */}
      <header className="glass" style={{ borderBottom: '1px solid var(--border)', padding: '0 28px', height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button onClick={() => navigate(-1)} style={{ display: 'flex', background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: 8, cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <ArrowLeft size={18} />
          </button>
          <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(6,182,212,0.3)' }}>
            <Zap size={18} color="white" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17 }}>✈️ {dest}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {itin?.days?.length || '?'} days
              {itin?.confidenceScore ? ` · ${itin.confidenceScore}% confidence` : ''}
              {itin?.startDate && itin?.endDate ? ` · ${itin.startDate} → ${itin.endDate}` : ''}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {itin?.flightInfo && itin.flightInfo.length > 0 && (
            <button onClick={() => setShowPriceWatch(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.3)', borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 600, color: 'var(--cyan)', cursor: 'pointer', transition: 'all 0.2s' }}>
              <Plane size={14} /> Watch Price
            </button>
          )}
          {itin?.tripId && itin?.userEmail && (
            <button onClick={handleCalendarSync} disabled={syncing}
              style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 8, padding: '7px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              <Calendar size={14} /> {syncing ? 'Syncing...' : 'Calendar'}
            </button>
          )}
          <Link to="/plan" style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--grad-orange)', color: 'white', borderRadius: 8, padding: '8px 16px', fontSize: 13, fontWeight: 700 }}>
            <RefreshCw size={14} /> New Trip
          </Link>
        </div>
      </header>

      {/* Sync message */}
      {syncMsg && (
        <div style={{ background: syncMsg.includes('✅') ? 'var(--success-bg)' : 'var(--warning-bg)', padding: '10px 28px', fontSize: 13, borderBottom: '1px solid var(--border)' }}>
          {syncMsg}
        </div>
      )}

      {/* Summary strip */}
      <div style={{ background: 'var(--bg-white)', borderBottom: '1px solid var(--border)', padding: '16px 28px' }}>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          {[
            { label: 'Budget', val: itin?.totalBudget ? `${currency}${itin.totalBudget.toLocaleString()}` : '—', color: 'var(--green)' },
            { label: 'Days', val: `${itin?.days?.length || '?'}`, color: 'var(--cyan)' },
            { label: 'Travelers', val: `${itin?.groupSize || 1}`, color: 'var(--purple)' },
            { label: 'Style', val: itin?.travelStyle || 'Standard', color: 'var(--orange)' },
            { label: 'Confidence', val: itin?.confidenceScore ? `${itin.confidenceScore}%` : '—', color: 'var(--yellow, #F59E0B)' },
          ].map(s => (
            <div key={s.label}>
              <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>{s.label}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: s.color, marginTop: 2 }}>{s.val}</div>
            </div>
          ))}
          {data.emailSent && <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--success-bg)', border: '1px solid var(--green)', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600, color: 'var(--green)' }}>📧 Email sent</div>}
          {data.pdfUrl && <a href={data.pdfUrl} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(139,92,246,0.1)', border: '1px solid var(--purple)', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600, color: 'var(--purple)' }}>📄 Download PDF</a>}
        </div>
      </div>

      {/* Tabs */}
      {tabs.length > 1 && (
        <div style={{ display: 'flex', gap: 2, padding: '0 28px', background: 'var(--bg-white)', borderBottom: '1px solid var(--border)' }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{ padding: '12px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer', border: 'none', background: 'none', color: activeTab === t.id ? 'var(--cyan)' : 'var(--text-muted)', borderBottom: activeTab === t.id ? '2px solid var(--cyan)' : '2px solid transparent', transition: 'all 0.2s' }}>
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '28px 28px 48px' }} className="fade-in">

          {/* Safety banner */}
          {itin?.safetyInfo && (
            <div style={{ marginBottom: 24, padding: '14px 18px', background: itin.safetyInfo.score >= 8 ? 'var(--success-bg)' : 'var(--warning-bg)', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Shield size={18} color={itin.safetyInfo.score >= 8 ? 'var(--green)' : '#F59E0B'} />
              <div>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Safety Score: {itin.safetyInfo.score}/10</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                  {itin.safetyInfo.advisories.map((a, i) => (
                    <span key={i} style={{ fontSize: 11, padding: '2px 10px', background: 'var(--bg-white)', borderRadius: 999, border: '1px solid var(--border)' }}>{a}</span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── TAB: Timeline ── */}
          {(activeTab === 'timeline' || tabs.length === 1) && (hasDays || hasFlights) && (
            <div>
              {/* ── Flight Details Section ── */}
              {hasFlights && (
                <div style={{ marginBottom: 32 }}>
                  <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Plane size={22} color="var(--cyan)" /> Flight Details
                  </h3>

                  {/* Departure / Return date bar */}
                  {(itin?.startDate || itin?.endDate) && (
                    <div style={{
                      display: 'flex', justifyContent: 'space-around', alignItems: 'center',
                      background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)',
                      borderRadius: 14, padding: '14px 20px', marginBottom: 18, textAlign: 'center',
                    }}>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Departure</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--cyan)', marginTop: 2 }}>{itin?.startDate || '—'}</div>
                      </div>
                      <div style={{ fontSize: 24, color: 'var(--cyan)' }}>→</div>
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Return</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--cyan)', marginTop: 2 }}>{itin?.endDate || '—'}</div>
                      </div>
                    </div>
                  )}

                  {/* Flight cards */}
                  {validFlights.map((f: any, fi: number) => {
                    const isReturn = f.type === 'return'
                    const from = f.departure || f.origin || f.departureAirport || ''
                    const to = f.arrival || f.destination || f.arrivalAirport || ''
                    const depCode = f.departureAirportCode || ''
                    const arrCode = f.arrivalAirportCode || ''

                    return (
                      <div key={fi} style={{
                        background: isReturn ? 'rgba(139,92,246,0.06)' : 'rgba(6,182,212,0.06)',
                        border: `1px solid ${isReturn ? 'rgba(139,92,246,0.2)' : 'rgba(6,182,212,0.2)'}`,
                        borderRadius: 16, padding: '20px 24px', marginBottom: 14,
                      }}>
                        {/* Flight header */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                          <span style={{ fontSize: 22 }}>{isReturn ? '🔙' : '✈️'}</span>
                          <span style={{ fontWeight: 800, fontSize: 16, color: isReturn ? 'var(--purple)' : 'var(--cyan)' }}>
                            {isReturn ? 'Return' : 'Outbound'}: {f.airline || ''} {f.flightNumber || ''}
                          </span>
                        </div>

                        {/* Route visualization */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                          <div style={{ textAlign: 'center', flex: 1 }}>
                            <div style={{ fontSize: 28 }}>🛫</div>
                            <div style={{ fontWeight: 800, fontSize: 16, marginTop: 4 }}>{depCode || from}</div>
                            {depCode && from && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{from}</div>}
                            {f.departureTime && <div style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 700, marginTop: 4 }}>{fmtTime(f.departureTime)}</div>}
                            {f.departureDate && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.departureDate}</div>}
                          </div>

                          <div style={{ flex: 1.2, textAlign: 'center', padding: '0 12px' }}>
                            {f.duration && (
                              <div style={{ fontSize: 13, color: isReturn ? 'var(--purple)' : 'var(--cyan)', fontWeight: 700, marginBottom: 6 }}>
                                ⏱️ {f.duration}
                              </div>
                            )}
                            <div style={{ height: 3, background: `linear-gradient(90deg, ${isReturn ? 'var(--purple)' : 'var(--cyan)'}, transparent)`, borderRadius: 2 }} />
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>{f.airline || ''}</div>
                          </div>

                          <div style={{ textAlign: 'center', flex: 1 }}>
                            <div style={{ fontSize: 28 }}>🛬</div>
                            <div style={{ fontWeight: 800, fontSize: 16, marginTop: 4 }}>{arrCode || to}</div>
                            {arrCode && to && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{to}</div>}
                            {f.arrivalTime && <div style={{ fontSize: 14, color: 'var(--text-secondary)', fontWeight: 700, marginTop: 4 }}>{fmtTime(f.arrivalTime)}</div>}
                          </div>
                        </div>

                        {/* Price + booking */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                          {(f.price || f.cost) ? (
                            <span style={{ fontWeight: 800, fontSize: 17, color: 'var(--green)' }}>
                              💰 {currency}{Number(f.price || f.cost).toLocaleString()}
                            </span>
                          ) : <span />}
                          {(f.bookingLink || f.bookingUrl) && (
                            <a href={f.bookingLink || f.bookingUrl} target="_blank" rel="noreferrer"
                               style={{
                                 display: 'inline-flex', alignItems: 'center', gap: 6,
                                 fontSize: 13, fontWeight: 700, color: 'var(--cyan)',
                                 padding: '8px 18px', borderRadius: 10,
                                 border: '1px solid rgba(6,182,212,0.3)',
                                 background: 'rgba(6,182,212,0.08)',
                                 textDecoration: 'none',
                               }}>
                              🎫 Book Flight <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Day-by-day cards */}
              {hasDays && itin!.days.map((day: DayPlan) => (
                <DayCard key={day.dayNumber} day={day} currency={currency} />
              ))}
            </div>
          )}

          {/* ── TAB: HTML ── */}
          {activeTab === 'html' && hasHtml && (
            <div dangerouslySetInnerHTML={{ __html: data!.itineraryHtml! }}
              style={{ all: 'revert', fontFamily: 'Inter, sans-serif' }} />
          )}

          {/* ── TAB: Budget ── */}
          {activeTab === 'budget' && itin?.budgetSummary && (
            <div>
              <h3 style={{ fontSize: 20, fontWeight: 800, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
                <DollarSign size={22} color="var(--green)" /> Budget Breakdown
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 14, marginBottom: 24 }}>
                {Object.entries(itin.budgetSummary.breakdown).map(([cat, vals]) => (
                  <div key={cat} className="card" style={{ padding: 16, textAlign: 'center' }}>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 6 }}>{cat}</div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--cyan)' }}>{currency}{vals.total.toLocaleString()}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{currency}{vals.perPersonPerDay}/person/day</div>
                  </div>
                ))}
              </div>
              {/* Utilization bar */}
              {(() => {
                const util = Number(itin.budgetSummary.utilization) || 0
                const safeUtil = isFinite(util) ? util : 0
                return (
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 13, fontWeight: 600 }}>
                  <span>Budget Utilization</span>
                  <span style={{ color: itin.budgetSummary.feasible !== false ? 'var(--green)' : 'var(--red)' }}>
                    {Math.round(safeUtil)}%
                  </span>
                </div>
                <div style={{ height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.min(safeUtil, 100)}%`, background: itin.budgetSummary.feasible !== false ? 'var(--grad-primary)' : 'var(--red)', borderRadius: 4, transition: 'width 0.6s ease' }} />
                </div>
                {itin.budgetSummary.alert && (
                  <div style={{ marginTop: 12, padding: '8px 12px', background: 'var(--warning-bg)', borderRadius: 8, fontSize: 13, color: 'var(--warning-text)' }}>⚠️ {itin.budgetSummary.alert}</div>
                )}
              </div>
                )
              })()}
            </div>
          )}

          {/* ── TAB: Insights ── */}
          {activeTab === 'insights' && itin?.localInsights && (
            <div>
              {itin.localInsights.hiddenGems?.length > 0 && (
                <div style={{ marginBottom: 28 }}>
                  <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14, color: 'var(--green)' }}>💎 Hidden Gems</h3>
                  {itin.localInsights.hiddenGems.map((g: any, i: number) => (
                    <div key={i} className="card" style={{ padding: '14px 18px', marginBottom: 10 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{g.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{g.snippet}</div>
                      {g.url && <a href={g.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--cyan)', marginTop: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><ExternalLink size={10} /> Source</a>}
                    </div>
                  ))}
                </div>
              )}
              {itin.localInsights.overrated?.length > 0 && (
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14, color: '#F59E0B' }}>⚠️ Possibly Overrated</h3>
                  {itin.localInsights.overrated.map((o: any, i: number) => (
                    <div key={i} className="card" style={{ padding: '14px 18px', marginBottom: 10, borderLeft: '3px solid #F59E0B' }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{o.title}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{o.snippet}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Fallback: show raw text response if no structured data */}
          {!hasDays && !hasHtml && data.response && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.8, color: 'var(--text-primary)' }}>{data.response}</div>
            </div>
          )}
        </div>
      </div>

      {/* ── Price Watch Modal ── */}
      {showPriceWatch && (
        <div className="modal-overlay" onClick={() => setShowPriceWatch(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ animation: 'fadeIn 0.25s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plane size={20} color="var(--cyan)" /> Flight Price Watch
              </h3>
              <button onClick={() => setShowPriceWatch(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.6 }}>
              Set a target price and we'll monitor flight prices for up to 14 days. You'll get an email alert when the price drops below your target.
            </p>

            {itin?.flightInfo && itin.flightInfo.length > 0 && (
              <div style={{ marginBottom: 18, padding: '12px 16px', background: 'var(--input-bg)', borderRadius: 12, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>Current Flight</div>
                {itin.flightInfo.map((f, i) => (
                  <div key={i} style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>{f.airline || 'Flight'} {f.flightNumber || ''} · {f.departure} → {f.arrival}</span>
                    <span style={{ fontWeight: 700, color: 'var(--green)' }}>{currency}{f.price?.toLocaleString() || '—'}</span>
                  </div>
                ))}
              </div>
            )}

            <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 8 }}>Target Price ({currency})</label>
            <input
              value={priceWatchTarget}
              onChange={e => setPriceWatchTarget(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder={`e.g. ${(itin?.flightInfo?.[0]?.price ? Math.round(itin.flightInfo[0].price * 0.85) : 5000).toLocaleString()}`}
              style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid var(--border)', background: 'var(--input-bg)', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}
            />

            {priceWatchMsg && (
              <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600,
                background: priceWatchStatus === 'success' ? 'var(--success-bg)' : 'var(--warning-bg)',
                color: priceWatchStatus === 'success' ? 'var(--green)' : 'var(--warning-text)',
                border: `1px solid ${priceWatchStatus === 'success' ? 'var(--green)' : 'var(--orange)'}`,
              }}>
                {priceWatchMsg}
              </div>
            )}

            <button
              onClick={handlePriceWatch}
              disabled={priceWatchStatus === 'loading' || !priceWatchTarget}
              style={{ width: '100%', padding: '14px', borderRadius: 12, border: 'none', background: 'var(--grad-primary)', color: 'white', fontSize: 15, fontWeight: 700, cursor: 'pointer', opacity: (priceWatchStatus === 'loading' || !priceWatchTarget) ? 0.5 : 1, transition: 'all 0.2s', boxShadow: '0 4px 16px rgba(6,182,212,0.3)' }}>
              {priceWatchStatus === 'loading' ? '⏳ Starting watch...' : '🔔 Start Price Watch'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
