import { useState, useRef, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ArrowLeft, IndianRupee, Mic, Send, Globe,
  Zap, LayoutDashboard, Loader2, MapPin, Sparkles,
  Download, Users, X, FileText,
  ChevronDown, ChevronUp, ExternalLink, Thermometer, Utensils, Shield, DollarSign, Calendar
} from 'lucide-react'
import { getSessionId, storeItinerary } from '../services/travelApi'
import type { TravelResponse, DayPlan, Activity } from '../services/travelApi'
import WorkflowSettingsModal from '../components/WorkflowSettingsModal'
// @ts-ignore — html2pdf.js has no TS types
import html2pdf from 'html2pdf.js'

const TAGS = ['Adventure', 'Culture', 'Shopping', 'Wellness', 'Food & Wine', 'Beach', 'Family', 'Luxury']

// ── Abbreviation blocklist (IATA codes + common short forms) ──
const CITY_ABBREVIATIONS = /^[A-Z]{2,4}$/
const BUDGET_WORDS = /^\s*(moderate|cheap|low|high|medium|expensive|budget|luxury|affordable|economical|reasonable)\s*$/i

// Sidebar is read-only visual feedback — no validation needed

type Msg =
  | { role: 'user'; text: string }
  | { role: 'agent'; agent: string; text: string; isHtml?: boolean; mapsLink?: string; isLoading?: boolean; isError?: boolean; suggestions?: string[]; needsInput?: boolean }

const WELCOME: Msg = {
  role: 'agent',
  agent: 'Travel AI',
  text: "👋 Hello! I'm your personal AI travel planner.\n\nTell me about your dream trip — destination, budget, dates, and travel style. I'll find the best flights, hotels, and activities for you.\n\n**Try:** *\"Plan a 7-day trip to Goa for 2 people, budget ₹60,000, we love beaches\"*",
}

function renderMarkdown(md: string): string {
  return md
    .replace(/^#{1,3}\s(.+)$/gm, '<strong style="font-size:15px;display:block;margin:12px 0 5px;color:var(--markdown-heading)">$1</strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code style="background:var(--markdown-code-bg);padding:1px 6px;border-radius:4px;font-size:12px;font-family:monospace">$1</code>')
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" style="color:#06B6D4;text-decoration:underline">$1 ↗</a>')
    .replace(/^[-*]\s(.+)$/gm, '<div style="padding:2px 0 2px 16px;color:var(--text-secondary)">• $1</div>')
    .replace(/^(\|.+\|)$/gm, (row) => {
      if (/^[\s|:-]+$/.test(row.replace(/\|/g, ''))) return ''
      const cells = row.split('|').filter(c => c.trim())
      return `<div style="display:flex;border-bottom:1px solid var(--border)">${cells.map(c => `<div style="flex:1;padding:7px 10px;font-size:13px">${c.trim()}</div>`).join('')}</div>`
    })
    .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid var(--border);margin:14px 0"/>')
    .replace(/\n{2,}/g, '<br/><br/>')
    .replace(/\n/g, '<br/>')
}

/**
 * Detect what n8n workflow is asking for and return contextual quick-reply chips.
 * awaitingBudget is set by the workflow's Ask Budget node.
 * awaitingDestination is inferred when destination is missing.
 */
function detectSuggestions(text: string, explicit?: string[], flags?: { awaitingBudget?: boolean }): string[] {
  if (explicit && explicit.length > 0) return explicit
  // Workflow Ask Budget node fires this exact path
  if (flags?.awaitingBudget)
    return ['₹30,000', '₹60,000', '₹1,00,000', '₹2,00,000', '$500', '$1,000', '$2,000', '€1,500']
  const t = text.toLowerCase()
  if (t.includes('budget') || t.includes('how much') || t.includes('spend') || t.includes('total budget'))
    return ['₹30,000', '₹60,000', '₹1,00,000', '₹2,00,000', '$500', '$1,000', '$2,000']
  if (t.includes('destination') || t.includes('where') || t.includes('which city') || t.includes('travel destination'))
    return ['Goa', 'Manali', 'Jaipur', 'Kerala', 'Bali', 'Paris', 'Bangkok', 'Dubai']
  if (t.includes('how many days') || t.includes('duration') || t.includes('how long'))
    return ['3 days', '5 days', '7 days', '10 days', '14 days']
  if (t.includes('travel style') || t.includes('type of trip') || t.includes('preference'))
    return ['Adventure', 'Culture & Heritage', 'Beach & Relaxation', 'Luxury', 'Family']
  if (t.includes('how many people') || t.includes('group size') || t.includes('travelers') || t.includes('persons'))
    return ['Solo (1)', '2 people', '3-4 people', '5+ people']
  if (t.includes('date') || t.includes('when'))
    return ['This weekend', 'Next week', 'Next month', 'Flexible dates']
  if (t.includes('email') || t.includes('send itinerary'))
    return ['Yes, send it!', 'No thanks']
  if (t.includes('from') || t.includes('origin') || t.includes('depart'))
    return ['Delhi', 'Mumbai', 'Bangalore', 'Hyderabad', 'Chennai', 'Kolkata']
  return []
}

const AGENTS = [
  { em: '🎯', name: 'Orchestrator' },
  { em: '✈️', name: 'Flights' },
  { em: '🏨', name: 'Hotels' },
  { em: '💰', name: 'Budget' },
  { em: '🛡️', name: 'Safety' },
  { em: '🗺️', name: 'Local Tips' },
]

export default function PlanPage() {
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [msgs, setMsgs] = useState<Msg[]>([WELCOME])
  const [input, setInput] = useState('')
  const [budget, setBudget] = useState('')
  const [destination, setDestination] = useState('')
  const [origin, setOrigin] = useState('')
  const [travelers, setTravelers] = useState('1')
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0])
  const [endDate, setEndDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 3)
    return d.toISOString().split('T')[0]
  })
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [voiceTranscript, setVoiceTranscript] = useState('')
  const [loadingStage, setLoadingStage] = useState(0)
  const [sessionId] = useState(() => getSessionId())
  const chatEndRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const [showWorkflowModal, setShowWorkflowModal] = useState(false)
  const recognitionRef = useRef<any>(null)
  const [itineraryResult, setItineraryResult] = useState<TravelResponse | null>(null)
  const [showItineraryPanel, setShowItineraryPanel] = useState(false)

  useEffect(() => {
    // Handle initial prompt from Dashboard (e.g. voice search)
    const state = location.state as { initialPrompt?: string }
    if (state?.initialPrompt) {
      window.history.replaceState({}, document.title)
      send(state.initialPrompt)
    }
  }, [location])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs])

  // FIX 4: Extended staged loading — 5s per stage to cover 45-90s workflow execution
  const LOADING_STAGES = [
    '🔍 Extracting your travel details...',
    '💱 Fetching live exchange rates...',
    '🌤️ Checking weather at destination...',
    '💰 Calculating budget allocation...',
    '🏨 Finding top hotels nearby...',
    '🛡️ Checking safety advisories...',
    '📖 Looking up cultural landmarks...',
    '💬 Scanning Reddit for hidden gems...',
    '✈️ Searching available flights...',
    '🗺️ Building route maps...',
    '⚖️ Judging itinerary quality...',
    '🔄 Finalizing your travel plan...',
    '📝 Almost done — polishing details...',
  ]
  useEffect(() => {
    if (!isLoading) return
    const timer = setInterval(() => setLoadingStage(s => (s + 1) % LOADING_STAGES.length), 5000)
    return () => clearInterval(timer)
  }, [isLoading])

  const toggle = (t: string) =>
    setActiveTags(p => p.includes(t) ? p.filter(x => x !== t) : [...p, t])

  const formatDateStr = (dateStr: string) => {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  }

  /**
   * Build the message string for the n8n workflow.
   * The workflow uses REGEX on the raw message to extract entities.
   * We construct a full natural-language sentence containing all
   * sidebar values so the regex in Normalize Input + Entity Extraction
   * will reliably match destination, budget, origin, days, and group size.
   */
  const buildMessage = (userInput: string, orig: string, dest: string, b: string, start: string, end: string, tags: string[], e: string, trav: string) => {
    // If no destination was extracted, fall back to the raw user input
    // so the workflow can attempt its own extraction
    if (!dest || dest.trim().length < 2) {
      return userInput.trim()
    }

    // Calculate trip duration in days
    let dayCount = 3
    if (start && end) {
      const diff = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24))
      if (diff > 0) dayCount = diff
    }

    // Build a structured sentence the n8n regex will always match
    const structured = [
      `Plan a trip to ${dest}`,
      orig ? `from ${orig}` : '',
      `for ${dayCount} days`,
      parseInt(trav) > 1 ? `with ${trav} people` : '',
      b ? `budget ₹${b}` : '',
      start && end ? `dates ${formatDateStr(start)} to ${formatDateStr(end)}` : '',
      tags.length > 0 ? `travel style: ${tags.join(', ')}` : '',
      e ? `email: ${e}` : '',
    ].filter(Boolean).join(', ')

    // Append the user's free-text input if it adds extra context
    const uTrimmed = userInput.trim()
    const isGeneric = /^(plan|go|help|start|create|make|build|book)/i.test(uTrimmed) && uTrimmed.length < 40
    if (uTrimmed && !isGeneric) {
      return `${structured}. Additional notes: ${uTrimmed}`
    }
    return structured
  }

  const send = async (override?: string) => {
    const text = override ?? input.trim()
    if (!text || isLoading) return

    setInput('')

    // ── Quick sidebar visual extraction (cosmetic only — NOT sent to webhook) ──
    const textLower = text.toLowerCase()
    const destMatch = text.match(/(?:to|visit|trip\s+to|going\s+to|travel(?:l?ing)?\s+to)\s+([a-zA-Z][a-zA-Z\s]*)/i)
    if (destMatch?.[1]) {
      const cleaned = destMatch[1].split(/\b(?:for|with|budget|from|and|on|in|during|my)\b/i)[0].trim()
      if (cleaned.length >= 2) setDestination(cleaned.replace(/\b\w/g, c => c.toUpperCase()))
    }
    const originMatch = text.match(/\bfrom\s+([A-Za-z][A-Za-z]+(?:\s[A-Za-z]+)*)/i)
    if (originMatch?.[1]) {
      const cleaned = originMatch[1].split(/\b(?:for|to|with|and|on|in|during|my|budget)\b/i)[0].trim()
      if (cleaned.length >= 2) setOrigin(cleaned.replace(/\b\w/g, c => c.toUpperCase()))
    }
    const budgetMatch = text.match(/(?:budget|under)[^\d]*([\d,]+)/i) || text.match(/[₹]\s*([\d,]+)/) || text.match(/(?:rs\.?|inr|rupees?)\s*([\d,]+)/i)
    if (budgetMatch) setBudget(budgetMatch[1].replace(/,/g, ''))
    const travMatch = text.match(/(\d+)\s*(?:people|persons?|pax|adults?|friends?|travell?ers?|members?)/i)
    if (travMatch) setTravelers(travMatch[1])
    const durationMatch = text.match(/(\d+)\s*days?/i)
    if (durationMatch) {
      const d = new Date(startDate)
      d.setDate(d.getDate() + parseInt(durationMatch[1]))
      setEndDate(d.toISOString().split('T')[0])
    }
    const emailMatch = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/)
    if (emailMatch) setEmail(emailMatch[0])

    // ── Show user message + loading bubble ──
    const userMsg: Msg = { role: 'user', text }
    const loadingMsg: Msg = { role: 'agent', agent: 'Travel AI', text: '', isLoading: true }
    setMsgs(p => [...p, userMsg, loadingMsg])
    setIsLoading(true)
    setLoadingStage(0)

    try {
      // ── DIRECT WEBHOOK — raw text goes straight to n8n, no transformation ──
      const WEBHOOK_URL = '/api/travel'

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 180_000) // 3 min

      const res = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,       // RAW user input
          sessionId,
          email: emailMatch?.[0] || email || '',
        }),
        signal: controller.signal,
      })

      clearTimeout(timeout)

      if (!res.ok) throw new Error(`Webhook HTTP ${res.status}: ${res.statusText}`)

      const raw = await res.json()
      console.log('[OrchTravelAI] Webhook response:', JSON.stringify(raw).slice(0, 800))

      // ── Normalize n8n response (array / wrapped / stringified) ──
      let data: any = raw
      if (Array.isArray(data)) data = data[0] || {}
      if (data.json && typeof data.json === 'object') data = data.json
      if (data.output && typeof data.output === 'string') {
        try { data = JSON.parse(data.output) } catch { /* keep */ }
      }

      // Parse itinerary if stringified
      if (typeof data.itinerary === 'string') {
        try { data.itinerary = JSON.parse(data.itinerary) } catch {
          const m = data.itinerary.match(/\{[\s\S]*\}/)
          if (m) try { data.itinerary = JSON.parse(m[0]) } catch { /* keep */ }
        }
      }

      // Flatten double-nesting (itinerary.itinerary)
      if (data.itinerary?.itinerary && typeof data.itinerary.itinerary === 'object') {
        const inner = data.itinerary.itinerary
        const outer = { ...data.itinerary }; delete outer.itinerary
        data.itinerary = { ...outer, ...inner }
      }

      // Ensure days/destination arrays
      if (data.itinerary && typeof data.itinerary === 'object') {
        if (!Array.isArray(data.itinerary.days)) data.itinerary.days = []
        if (!Array.isArray(data.itinerary.destination)) {
          data.itinerary.destination = data.itinerary.destination
            ? [data.itinerary.destination] : ['Unknown']
        }
        // Normalize flight data: collect from all possible sources
        // Agent may use: flightInfo, flights, flightDetails, flight_info, best_flights
        const flightSources = [
          data.itinerary.flightInfo,
          data.itinerary.flights,
          data.itinerary.flightDetails,
          data.itinerary.flight_info,
          data.itinerary.best_flights,
          data.flightInfo,     // top-level from Format Webhook Response node
          data.flights,        // top-level alternative
        ]
        // Pick the first source that is a non-empty array (or non-null object)
        let bestFlightData: any = null
        for (const src of flightSources) {
          if (!src) continue
          if (Array.isArray(src) && src.length > 0) { bestFlightData = src; break }
          if (!Array.isArray(src) && typeof src === 'object') { bestFlightData = [src]; break }
        }
        data.itinerary.flightInfo = bestFlightData
      }

      console.log('[OrchTravelAI] Itinerary days:', data.itinerary?.days?.length,
        'dest:', data.itinerary?.destination, 'status:', data.status,
        'flightInfo:', data.itinerary?.flightInfo ? JSON.stringify(data.itinerary.flightInfo).slice(0, 200) : 'NONE')

      // ── Build TravelResponse ──
      const result: TravelResponse = {
        status: data.status || 'success',
        message: data.message || data.response || '',
        response: data.response || data.message || '',
        itinerary: data.itinerary || null,
        itineraryHtml: data.itineraryHtml || undefined,
        tripId: data.tripId || data.id || '',
        confidenceScore: data.confidenceScore || 0,
        emailSent: data.emailSent || false,
        pdfUrl: data.pdfUrl || null,
        audioAvailable: data.audioAvailable || false,
        googleMapsLink: data.googleMapsLink || undefined,
        suggestions: data.suggestions || undefined,
        purchasingPower: data.purchasingPower || undefined,
        localInsights: data.localInsights || data.itinerary?.localInsights || undefined,
      }

      // ── Display based on status ──
      const removeLoading = (p: Msg[]) => p.filter(m => !(m.role === 'agent' && (m as any).isLoading))

      if (result.status === 'needs_input') {
        const txt = result.response || result.message || 'I need a bit more information.'
        const chips = detectSuggestions(txt, result.suggestions, {
          awaitingBudget: (data as any).awaitingBudget === true,
        })
        setMsgs(p => [...removeLoading(p),
        { role: 'agent', agent: 'Travel AI', text: txt, needsInput: true, suggestions: chips } as any,
        ])

      } else if (result.status === 'blocked') {
        setMsgs(p => [...removeLoading(p),
        { role: 'agent', agent: 'Travel AI', text: result.response || 'I can only help with travel planning.', isError: true },
        ])

      } else if (result.status === 'error') {
        setMsgs(p => [...removeLoading(p),
        { role: 'agent', agent: 'Travel AI', text: result.message || 'Workflow error. Please try again.', isError: true },
        ])

      } else {
        // ── SUCCESS ──
        storeItinerary(result, emailMatch?.[0] || email || undefined)
        const itin = result.itinerary
        const hasDays = !!(itin && Array.isArray(itin.days) && itin.days.length > 0 && !itin.parseError)
        const hasFlights = !!(itin?.flightInfo && (Array.isArray(itin.flightInfo) ? itin.flightInfo.length > 0 : true))
        const hasItin = hasDays || hasFlights
        const dest = itin ? (Array.isArray(itin.destination) ? itin.destination.join(', ') : itin.destination || 'Your trip') : ''

        console.log('[OrchTravelAI] hasItin:', hasItin, 'hasDays:', hasDays, 'hasFlights:', hasFlights)

        if (hasItin) {
          setItineraryResult(result)
          setShowItineraryPanel(true)
        }

        const badges = [
          itin?.days?.length ? `📅 ${itin.days.length} days` : '',
          itin?.groupSize ? `👥 ${itin.groupSize} travelers` : '',
          itin?.totalBudget ? `💰 ${itin.currency || '₹'}${itin.totalBudget.toLocaleString()}` : '',
          result.confidenceScore ? `🎯 ${result.confidenceScore}% match` : '',
          result.emailSent ? '📧 Email sent' : '',
        ].filter(Boolean).join(' · ')

        let summaryText: string
        if (hasItin) {
          summaryText = `✅ **${dest}** itinerary is ready!\n\n${badges}\n\nClick **View Full Itinerary** for the complete day-by-day plan.`
        } else if (itin?.parseError) {
          const rawText = (itin as any).rawOutput || result.response || result.message || ''
          summaryText = `⚠️ **AI had trouble structuring the itinerary**\n\n${rawText || 'Please try again with a clearer request.'}`
        } else if ((itin as any)?.error || (itin as any)?.message) {
          // Workflow returned status:success but itinerary contains an error (e.g. missing_destination)
          summaryText = (itin as any).message || result.response || result.message || 'The workflow needs more information. Please try again.'
        } else {
          // Workflow responded but no structured itinerary — show whatever text came back
          summaryText = result.response || result.message || 'Your request has been processed.'
        }

        setMsgs(p => [...removeLoading(p), {
          role: 'agent' as const,
          agent: 'Travel AI',
          text: summaryText,
          isHtml: false,
          mapsLink: result.googleMapsLink || undefined,
          hasItinerary: hasItin,
          itineraryResult: result,
        } as any])
      }

    } catch (err: any) {
      const errMsg = err?.name === 'AbortError'
        ? 'Request timed out after 3 minutes. The workflow may still be running — check your email.'
        : (err?.message || 'Unknown error')
      const isTimeout = errMsg.includes('timed out') || errMsg.includes('Abort')
      const isNetwork = errMsg.includes('reach') || errMsg.includes('connect') || errMsg.includes('fetch') || errMsg.includes('Failed')
      setMsgs(p => [
        ...p.filter(m => !(m.role === 'agent' && (m as any).isLoading)),
        {
          role: 'agent', agent: 'Travel AI', isError: true,
          text: isTimeout
            ? `⏱️ **Request timed out**\n\nThe workflow is taking longer than 3 minutes. Check your email for results.\n\n_${errMsg}_`
            : isNetwork
              ? `📡 **Connection failed**\n\nCouldn't reach the n8n workflow. Make sure:\n• Workflow is **Active** in n8n\n• Webhook URL is correct\n\n_${errMsg}_`
              : `⚠️ **Error**\n\n${errMsg}`,
        },
      ])
    } finally {
      setIsLoading(false)
      setLoadingStage(0)
    }
  }

  const handleVoicePrompt = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Please try Chrome or Edge.')
      return
    }

    // Toggle off — stop listening
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      setVoiceTranscript('')
      return
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    recognition.lang = 'en-IN'
    recognition.interimResults = true  // Real-time transcript
    recognition.continuous = true      // Keep listening
    recognition.maxAlternatives = 1

    recognition.onstart = () => { setIsListening(true); setVoiceTranscript('') }
    recognition.onend = () => { setIsListening(false); setVoiceTranscript(''); recognitionRef.current = null }
    recognition.onerror = () => { setIsListening(false); setVoiceTranscript(''); recognitionRef.current = null }

    recognition.onresult = (event: any) => {
      let interim = ''
      let final = ''
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          final += result[0].transcript
        } else {
          interim += result[0].transcript
        }
      }
      if (final) {
        setInput(final)
        setVoiceTranscript('')
        recognition.stop()
        send(final)
      } else {
        setVoiceTranscript(interim)
      }
    }

    recognition.start()
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: 'var(--bg)', overflow: 'hidden' }}>

      {/* ── Sidebar ── */}
      <aside className="glass" style={{
        width: 300, borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', flexShrink: 0, overflowY: 'auto',
        zIndex: 10,
      }}>
        {/* Logo */}
        <div style={{ padding: '24px 24px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/" style={{ color: 'var(--text-muted)', display: 'flex' }}><ArrowLeft size={18} /></Link>
          <div style={{ width: 32, height: 32, borderRadius: 10, background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,229,255,0.2)' }}>
            <Zap size={16} color="white" />
          </div>
          <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.5px' }}>OrchTravel<span className="text-gradient">AI</span></span>
        </div>

        {/* Trip Details — Read-only visual feedback from chat input */}
        <div style={{ padding: '24px 24px 0' }}>
          <p className="label-caption" style={{ marginBottom: 6 }}>Detected Trip Details</p>
          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.5 }}>Auto-extracted from your message. These are <strong>not</strong> sent to the workflow.</p>

          {/* Origin City */}
          <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Origin City</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', marginBottom: 18, opacity: origin ? 1 : 0.5 }}>
            <Globe size={15} style={{ color: 'var(--purple)', flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{origin || 'Awaiting input...'}</span>
          </div>

          {/* Destination */}
          <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Destination</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', marginBottom: 18, opacity: destination ? 1 : 0.5 }}>
            <MapPin size={15} style={{ color: 'var(--cyan)', flexShrink: 0 }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{destination || 'Awaiting input...'}</span>
          </div>

          {/* Budget */}
          <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Budget</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', marginBottom: 18, opacity: budget ? 1 : 0.5 }}>
            <IndianRupee size={15} style={{ color: 'var(--green)', flexShrink: 0 }} />
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{budget ? `₹${Number(budget).toLocaleString()}` : 'Awaiting input...'}</span>
          </div>

          {/* Travelers */}
          <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Travelers</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', marginBottom: 18, opacity: travelers !== '1' ? 1 : 0.5 }}>
            <Users size={15} style={{ color: 'var(--orange)', flexShrink: 0 }} />
            <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{travelers}</span>
          </div>

          {/* Dates */}
          <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Travel Dates</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 18 }}>
            <div style={{ background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 12px' }}>
              <div className="label-caption" style={{ fontSize: 8, marginBottom: 4 }}>FROM</div>
              <span style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 600 }}>{startDate ? new Date(startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
            </div>
            <div style={{ background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '10px 12px' }}>
              <div className="label-caption" style={{ fontSize: 8, marginBottom: 4 }}>TO</div>
              <span style={{ fontSize: 12, color: 'var(--text-primary)', fontWeight: 600 }}>{endDate ? new Date(endDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
            </div>
          </div>

          {/* Email */}
          <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Email</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 12, padding: '12px 14px', marginBottom: 22, opacity: email ? 1 : 0.5 }}>
            <span style={{ fontSize: 14, flexShrink: 0 }}>✉️</span>
            <span style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>{email || 'Awaiting input...'}</span>
          </div>

          {/* Style Tags — auto-detected, not interactive */}
          <label className="label-caption" style={{ marginBottom: 14, display: 'block' }}>Detected Style</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
            {TAGS.map(t => (
              <span key={t} style={{
                padding: '6px 14px', borderRadius: 999, fontSize: 12, fontWeight: 600,
                transition: 'all 0.3s',
                border: activeTags.includes(t) ? '1.5px solid var(--cyan)' : '1px solid var(--border)',
                background: activeTags.includes(t) ? 'var(--input-bg)' : 'transparent',
                color: activeTags.includes(t) ? 'var(--cyan)' : 'var(--text-muted)',
                boxShadow: activeTags.includes(t) ? '0 2px 8px rgba(6,182,212,0.15)' : 'none',
                opacity: activeTags.includes(t) ? 1 : 0.4,
              }}>
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div style={{ borderTop: '1px solid var(--border)', margin: '0 24px' }} />

        {/* Active Agents */}
        <div style={{ padding: '24px 24px', flex: 1 }}>
          <p className="label-caption" style={{ marginBottom: 16 }}>Network Status</p>
          {AGENTS.map(a => (
            <div key={a.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <span style={{ fontSize: 18, width: 28, textAlign: 'center' }}>{a.em}</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', flex: 1 }}>{a.name} Agent</span>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', display: 'inline-block', flexShrink: 0, animation: 'pulse-dot 2s ease-in-out infinite', boxShadow: '0 0 8px var(--green)' }} />
            </div>
          ))}
        </div>
      </aside>

      {/* ── Main ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>

        {/* Header */}
        <header className="glass" style={{
          borderBottom: '1px solid var(--border)',
          padding: '0 32px', height: 64,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
          zIndex: 5,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 10px var(--green)', animation: 'pulse-dot 2s ease-in-out infinite' }} />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--green)', letterSpacing: '0.3px' }}>AI Agents Live</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {email && (
              <span className="label-caption" style={{ color: 'var(--cyan)', background: 'rgba(6,182,212,0.1)', padding: '6px 12px', borderRadius: 999 }}>
                {email}
              </span>
            )}
            <button
              onClick={() => setShowWorkflowModal(true)}
              title="Change n8n Workflow"
              style={{ background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
            >
              <Zap size={14} /> Workflow
            </button>
            <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--text-primary)', color: 'var(--bg)', padding: '10px 20px', borderRadius: 12, fontSize: 14, fontWeight: 700, textDecoration: 'none', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
              <LayoutDashboard size={16} /> Dashboard
            </Link>
          </div>
        </header>

        {/* Chat */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          {msgs.map((m, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 12, alignItems: 'flex-start' }}>

              {/* Agent avatar */}
              {m.role === 'agent' && (
                <div style={{
                  width: 34, height: 34, borderRadius: 10,
                  background: (m as any).isError ? 'var(--accent-red-bg)' : 'linear-gradient(135deg,#06B6D4,#8B5CF6)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 15,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                }}>
                  {(m as any).isError ? '⚠️' : '✈️'}
                </div>
              )}

              <div style={{ maxWidth: '68%' }}>
                {m.role === 'agent' && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {(m as any).agent}
                  </span>
                )}

                {/* Bubble */}
                <div style={{
                  background: m.role === 'user'
                    ? 'var(--grad-primary)'
                    : (m as any).isError ? 'var(--accent-red-bg)' : 'rgba(255,255,255,0.03)',
                  color: m.role === 'user' ? 'white' : (m as any).isError ? 'var(--red)' : 'var(--text-primary)',
                  borderRadius: m.role === 'user' ? '20px 20px 4px 20px' : '4px 20px 20px 20px',
                  padding: '16px 20px',
                  fontSize: 14,
                  lineHeight: 1.8,
                  boxShadow: m.role === 'user'
                    ? '0 8px 16px rgba(0,229,255,0.2)'
                    : '0 4px 12px rgba(0,0,0,0.2)',
                  border: m.role !== 'user'
                    ? `1px solid ${(m as any).isError ? '#FF1744' : 'rgba(255,255,255,0.08)'}`
                    : 'none',
                  backdropFilter: m.role !== 'user' ? 'blur(12px)' : 'none',
                }}>
                  {(m as any).isLoading ? (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', color: 'var(--text-muted)', padding: '6px 0', minWidth: 260 }}>
                      <Loader2 size={15} style={{ animation: 'spin 1s linear infinite', flexShrink: 0 }} />
                      <span style={{ fontSize: 13, transition: 'opacity 0.3s' }}>{LOADING_STAGES[loadingStage]}</span>
                    </div>
                  ) : (m as any).isHtml ? (
                    <div dangerouslySetInnerHTML={{ __html: m.text }} style={{ all: 'revert', fontFamily: 'inherit' }} />
                  ) : (
                    <div dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text) }} />
                  )}
                </div>

                {/* Action buttons */}
                {m.role === 'agent' && !(m as any).isLoading && !(m as any).isError && (
                  <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(m as any).mapsLink && (
                      <a href={(m as any).mapsLink} target="_blank" rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'var(--chip-bg)', color: '#06B6D4', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 12px', fontSize: 12, fontWeight: 600, textDecoration: 'none' }}>
                        <MapPin size={12} /> View Route
                      </a>
                    )}
                    {(m as any).hasItinerary && (
                      <button onClick={() => { setItineraryResult((m as any).itineraryResult); setShowItineraryPanel(true) }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--grad-primary)', color: 'white', border: 'none', borderRadius: 10, padding: '10px 20px', fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 16px rgba(6,182,212,0.4)', transition: 'all 0.2s' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 24px rgba(6,182,212,0.5)' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = ''; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 16px rgba(6,182,212,0.4)' }}>
                        <Sparkles size={14} /> View Full Itinerary
                      </button>
                    )}
                  </div>
                )}

                {/* Smart suggestion chips — shown when n8n needs input */}
                {m.role === 'agent' && i === msgs.length - 1 && (m as any).suggestions?.length > 0 && !isLoading && (
                  <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap', animation: 'fadeIn 0.4s ease' }}>
                    {(m as any).suggestions.map((s: string) => (
                      <button key={s} onClick={() => { setInput(s); send(s) }}
                        style={{
                          padding: '7px 16px', borderRadius: 999, fontSize: 12, fontWeight: 600,
                          cursor: 'pointer', transition: 'all 0.2s',
                          border: '1px solid rgba(6,182,212,0.4)',
                          background: 'rgba(6,182,212,0.08)',
                          color: 'var(--cyan)',
                          boxShadow: '0 0 8px rgba(6,182,212,0.1)',
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(6,182,212,0.2)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 14px rgba(6,182,212,0.25)' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(6,182,212,0.08)'; (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 0 8px rgba(6,182,212,0.1)' }}>
                        {s}
                      </button>
                    ))}
                  </div>
                )}

                {/* Timestamp */}
                {!(m as any).isLoading && (
                  <span style={{ fontSize: 11, color: '#CBD5E1', display: 'block', marginTop: 5, textAlign: m.role === 'user' ? 'right' : 'left' }}>
                    {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Input area */}
        <div style={{ background: 'var(--input-bar-bg)', borderTop: '1px solid var(--border)', padding: '16px 32px 20px', flexShrink: 0 }}>

          {/* Voice transcript live display */}
          {isListening && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, padding: '10px 16px',
              background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)',
              borderRadius: 12, animation: 'fadeIn 0.3s ease',
            }}>
              <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} style={{
                    width: 3, borderRadius: 2, background: '#EF4444',
                    animation: `pulse-dot 0.8s ease-in-out ${i * 0.15}s infinite`,
                    height: [8, 14, 10, 16, 12][i - 1],
                  }} />
                ))}
              </div>
              <span style={{ fontSize: 13, color: '#EF4444', fontWeight: 600 }}>Listening...</span>
              {voiceTranscript && (
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontStyle: 'italic', flex: 1 }}>
                  "{voiceTranscript}"
                </span>
              )}
              <button onClick={handleVoicePrompt}
                style={{ fontSize: 11, padding: '4px 12px', borderRadius: 999, border: '1px solid rgba(239,68,68,0.3)', background: 'rgba(239,68,68,0.12)', color: '#EF4444', cursor: 'pointer', fontWeight: 600 }}>
                Stop
              </button>
            </div>
          )}

          {/* Quick prompts */}
          {msgs.length <= 1 && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
              {[
                '7 days in Bali for 2, budget ₹1,20,000',
                '5 days Rajasthan heritage tour',
                'Weekend trip to Coorg, luxury stay',
              ].map(p => (
                <button key={p} onClick={() => { setInput(p); send(p) }}
                  style={{ fontSize: 12, padding: '6px 14px', borderRadius: 999, border: '1px solid var(--chip-border)', background: 'var(--chip-bg)', color: 'var(--text-secondary)', cursor: 'pointer', fontWeight: 500, transition: 'all 0.15s' }}>
                  {p}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, alignItems: 'center', background: 'var(--input-bg)', border: isListening ? '1.5px solid rgba(239,68,68,0.4)' : '1.5px solid var(--border)', borderRadius: 14, padding: '4px 6px 4px 16px', boxShadow: isListening ? '0 0 12px rgba(239,68,68,0.1)' : '0 1px 4px rgba(0,0,0,0.04)', transition: 'all 0.3s' }}>
            <button
              onClick={handleVoicePrompt}
              className={isListening ? 'pulse-voice' : ''}
              style={{ background: isListening ? 'rgba(239,68,68,0.15)' : 'none', border: 'none', color: isListening ? '#EF4444' : 'var(--text-muted)', display: 'flex', cursor: 'pointer', padding: 6, borderRadius: 8, transition: 'all 0.2s' }}
              title={isListening ? 'Stop listening' : 'Start voice input'}
            >
              <Mic size={18} />
            </button>
            <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', display: 'flex', cursor: 'pointer', padding: 4 }}>
              <Globe size={18} />
            </button>
            <input
              value={voiceTranscript || input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              disabled={isLoading || isListening}
              placeholder={isListening ? 'Speak now...' : isLoading ? 'Agents working, please wait…' : 'Ask me to plan your perfect trip…'}
              style={{ flex: 1, border: 'none', background: 'transparent', fontSize: 14, color: isListening ? 'var(--text-muted)' : 'var(--text-primary)', padding: '10px 0', fontStyle: isListening ? 'italic' : 'normal' }}
            />
            <button onClick={() => send()} disabled={isLoading || !input.trim()}
              style={{
                width: 44, height: 44, borderRadius: 12, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isLoading || !input.trim() ? 'var(--border)' : 'var(--grad-primary)',
                color: isLoading || !input.trim() ? 'var(--text-muted)' : 'white',
                cursor: isLoading || !input.trim() ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s', flexShrink: 0, boxShadow: input.trim() && !isLoading ? '0 4px 12px rgba(0,229,255,0.3)' : 'none',
              }}>
              {isLoading
                ? <Loader2 size={17} style={{ animation: 'spin 1s linear infinite' }} />
                : <Send size={17} />
              }
            </button>
          </div>

          <p style={{ fontSize: 11.5, color: 'var(--text-muted)', textAlign: 'center', marginTop: 12 }}>
            <Sparkles size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: 'middle' }} />
            AI-powered travel planning · Real-time flights &amp; hotels · Personalized itineraries
          </p>
        </div>
      </div>

      {showWorkflowModal && <WorkflowSettingsModal onClose={() => setShowWorkflowModal(false)} />}

      {/* ── Itinerary Results Panel (FIX 1: client-side PDF + FIX 3: parseError guard) ── */}
      {showItineraryPanel && itineraryResult && itineraryResult.itinerary && !itineraryResult.itinerary.parseError && (() => {
        const itin = itineraryResult.itinerary!
        const currency = itin.currency || '₹'
        const destName = Array.isArray(itin.destination) ? itin.destination.join(', ') : (itin.destination || 'Your Trip')
        const hasDays = Array.isArray(itin.days) && itin.days.length > 0

        // FIX 1: Client-side PDF generation using html2pdf.js
        const handleDownloadPdf = () => {
          const el = document.getElementById('itinerary-panel-content')
          if (!el) return
          html2pdf()
            .set({
              margin: [10, 10, 10, 10],
              filename: `${destName.replace(/[^a-zA-Z0-9]/g, '_')}_Itinerary.pdf`,
              image: { type: 'jpeg', quality: 0.95 },
              html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
              jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
              pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
            })
            .from(el)
            .save()
        }

        return (
          <div className="itinerary-panel-overlay">
            <div className="itinerary-panel-backdrop" onClick={() => setShowItineraryPanel(false)} />
            <div className="itinerary-panel">
              {/* Panel Header */}
              <div className="itinerary-panel-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sparkles size={18} color="white" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 17 }}>✈️ {destName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {itin.days?.length || '?'} days
                      {itin.confidenceScore ? ` · ${itin.confidenceScore}% confidence` : ''}
                      {itin.startDate && itin.endDate ? ` · ${itin.startDate} → ${itin.endDate}` : ''}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {/* FIX 1: Client-side PDF download — backend pdfUrl is always null */}
                  <button onClick={handleDownloadPdf} className="pdf-download-btn" id="download-pdf-btn">
                    <Download size={16} /> Download PDF
                  </button>
                  <button onClick={() => navigate('/itinerary', { state: { view: 'detail', itinerary: itineraryResult } })}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 14px', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <ExternalLink size={14} /> Full View
                  </button>
                  <button onClick={() => setShowItineraryPanel(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: 4 }}>
                    <X size={20} />
                  </button>
                </div>
              </div>

              <div className="itinerary-panel-content" id="itinerary-panel-content">
                {/* Summary Stats */}
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
                  {[
                    { label: 'Budget', val: itin.totalBudget ? `${currency}${itin.totalBudget.toLocaleString()}` : '—', color: 'var(--green)' },
                    { label: 'Days', val: `${itin.days?.length || '?'}`, color: 'var(--cyan)' },
                    { label: 'Travelers', val: `${itin.groupSize || 1}`, color: 'var(--purple)' },
                    { label: 'Style', val: itin.travelStyle || 'Standard', color: 'var(--orange)' },
                  ].map(s => (
                    <div key={s.label} className="stat-card">
                      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>{s.label}</div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: s.color, marginTop: 2 }}>{s.val}</div>
                    </div>
                  ))}
                  {itineraryResult.emailSent && <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', background: 'var(--success-bg)', border: '1px solid var(--green)', borderRadius: 12, fontSize: 12, fontWeight: 600, color: 'var(--green)' }}>📧 Email sent</div>}
                </div>

                {/* Safety Banner */}
                {itin.safetyInfo && (
                  <div style={{ marginBottom: 20, padding: '14px 18px', background: itin.safetyInfo.score >= 8 ? 'var(--success-bg)' : 'var(--warning-bg)', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Shield size={18} color={itin.safetyInfo.score >= 8 ? 'var(--green)' : '#F59E0B'} />
                    <div>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>Safety: {itin.safetyInfo.score}/10</span>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                        {itin.safetyInfo.advisories.map((a, i) => (
                          <span key={i} style={{ fontSize: 11, padding: '2px 10px', background: 'var(--bg-white)', borderRadius: 999, border: '1px solid var(--border)' }}>{a}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Budget Summary */}
                {itin.budgetSummary?.breakdown && (
                  <div style={{ marginBottom: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <DollarSign size={18} color="var(--green)" /> Budget Breakdown
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))', gap: 10, marginBottom: 14 }}>
                      {Object.entries(itin.budgetSummary.breakdown).map(([cat, vals]) => (
                        <div key={cat} className="stat-card" style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{cat}</div>
                          <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--cyan)' }}>{currency}{vals.total.toLocaleString()}</div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{currency}{vals.perPersonPerDay}/pp/day</div>
                        </div>
                      ))}
                    </div>
                    {/* Utilization bar */}
                    {(() => {
                      const util = Number(itin.budgetSummary.utilization) || 0
                      const safeUtil = isFinite(util) ? util : 0
                      return (
                        <div style={{ padding: '12px 16px', background: 'var(--bg-white)', borderRadius: 12, border: '1px solid var(--border)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12, fontWeight: 600 }}>
                            <span>Utilization</span>
                            <span style={{ color: itin.budgetSummary.feasible !== false ? 'var(--green)' : 'var(--red)' }}>{Math.round(safeUtil)}%</span>
                          </div>
                          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${Math.min(safeUtil, 100)}%`, background: itin.budgetSummary.feasible !== false ? 'var(--grad-primary)' : 'var(--red)', borderRadius: 3, transition: 'width 0.6s ease' }} />
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                )}

                {/* ── Flight Information ── */}
                {(() => {
                  const flights = itin.flightInfo || (itin as any).flights || (itin as any).flightDetails
                  if (!flights) return null
                  const flightList: any[] = Array.isArray(flights) ? flights : [flights]
                  // Filter — keep flight if it has useful route data, even without airline
                  const validFlights = flightList.filter(f => {
                    if (!f || typeof f !== 'object') return false
                    // Skip entries that are just error messages
                    const airline = (f.airline || '').toString()
                    if (/no\s*(direct|flights|available)|consider\s*(train|bus|alternative)/i.test(airline)) return false
                    // Keep if it has a route (from → to) OR a price OR a valid airline
                    const hasRoute = !!(f.departure || f.origin || f.departureAirport) && !!(f.arrival || f.destination || f.arrivalAirport)
                    const hasPrice = !!(f.price || f.cost)
                    const hasAirline = !!airline && airline !== 'N/A' && airline.length > 1
                    return hasRoute || hasPrice || hasAirline
                  })
                  // Clean up N/A airlines for display
                  validFlights.forEach(f => {
                    if (!f.airline || f.airline === 'N/A') {
                      const from = f.departure || f.origin || f.departureAirport || ''
                      const to = f.arrival || f.destination || f.arrivalAirport || ''
                      f.airline = from && to ? `${from} → ${to}` : 'Flight'
                    }
                  })
                  if (validFlights.length === 0) return null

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
                    } catch { }
                    return s
                  }

                  return (
                    <div style={{ marginBottom: 24 }}>
                      <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                        ✈️ Flight Details
                      </h3>

                      {/* Departure / Return date bar */}
                      {(itin.startDate || itin.endDate) && (
                        <div style={{
                          display: 'flex', justifyContent: 'space-around', alignItems: 'center',
                          background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.15)',
                          borderRadius: 12, padding: '10px 16px', marginBottom: 14, textAlign: 'center',
                        }}>
                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Departure</div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--cyan)' }}>{itin.startDate || '—'}</div>
                          </div>
                          <div style={{ fontSize: 20, color: 'var(--cyan)' }}>→</div>
                          <div>
                            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Return</div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--cyan)' }}>{itin.endDate || '—'}</div>
                          </div>
                        </div>
                      )}

                      {validFlights.map((f, fi) => {
                        const isReturn = f.type === 'return'
                        const from = f.departure || f.origin || f.departureAirport || ''
                        const to = f.arrival || f.destination || f.arrivalAirport || ''
                        const depCode = f.departureAirportCode || ''
                        const arrCode = f.arrivalAirportCode || ''

                        return (
                          <div key={fi} style={{
                            background: isReturn ? 'rgba(139,92,246,0.06)' : 'rgba(6,182,212,0.06)',
                            border: `1px solid ${isReturn ? 'rgba(139,92,246,0.2)' : 'rgba(6,182,212,0.2)'}`,
                            borderRadius: 14, padding: '16px 20px', marginBottom: 12,
                          }}>
                            {/* Flight header */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                              <span style={{ fontSize: 18 }}>{isReturn ? '🔙' : '✈️'}</span>
                              <span style={{ fontWeight: 800, fontSize: 14, color: isReturn ? 'var(--purple)' : 'var(--cyan)' }}>
                                {isReturn ? 'Return' : 'Outbound'}: {f.airline || ''} {f.flightNumber || ''}
                              </span>
                            </div>

                            {/* Route visualization */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                              {/* Departure */}
                              <div style={{ textAlign: 'center', flex: 1 }}>
                                <div style={{ fontSize: 22 }}>🛫</div>
                                <div style={{ fontWeight: 800, fontSize: 14 }}>{depCode || from}</div>
                                {depCode && from && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{from}</div>}
                                {f.departureTime && <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>{fmtTime(f.departureTime)}</div>}
                                {f.departureDate && <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{f.departureDate}</div>}
                              </div>

                              {/* Duration line */}
                              <div style={{ flex: 1.2, textAlign: 'center', padding: '0 8px' }}>
                                {f.duration && (
                                  <div style={{ fontSize: 11, color: isReturn ? 'var(--purple)' : 'var(--cyan)', fontWeight: 700, marginBottom: 4 }}>
                                    ⏱️ {f.duration}
                                  </div>
                                )}
                                <div style={{ height: 2, background: `linear-gradient(90deg, ${isReturn ? 'var(--purple)' : 'var(--cyan)'}, transparent)`, borderRadius: 1 }} />
                                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>{f.airline || ''}</div>
                              </div>

                              {/* Arrival */}
                              <div style={{ textAlign: 'center', flex: 1 }}>
                                <div style={{ fontSize: 22 }}>🛬</div>
                                <div style={{ fontWeight: 800, fontSize: 14 }}>{arrCode || to}</div>
                                {arrCode && to && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{to}</div>}
                                {f.arrivalTime && <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>{fmtTime(f.arrivalTime)}</div>}
                              </div>
                            </div>

                            {/* Price + booking */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                              {(f.price || f.cost) ? (
                                <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--green)' }}>
                                  💰 {currency}{Number(f.price || f.cost).toLocaleString()}
                                </span>
                              ) : <span />}
                              {(f.bookingLink || f.bookingUrl) && (
                                <a href={f.bookingLink || f.bookingUrl} target="_blank" rel="noreferrer"
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 4,
                                    fontSize: 12, fontWeight: 700, color: 'var(--cyan)',
                                    padding: '6px 14px', borderRadius: 8,
                                    border: '1px solid rgba(6,182,212,0.3)',
                                    background: 'rgba(6,182,212,0.08)',
                                    textDecoration: 'none',
                                  }}>
                                  🎫 Book Flight <ExternalLink size={10} />
                                </a>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )
                })()}

                {/* Day-by-Day Timeline */}
                {hasDays && (
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Calendar size={18} color="var(--cyan)" /> Day-by-Day Itinerary
                    </h3>
                    {itin.days.map((day: DayPlan) => (
                      <div key={day.dayNumber} style={{ marginBottom: 28 }}>
                        {/* Day header */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                          <div style={{ width: 48, height: 48, borderRadius: 14, background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 16, color: 'white', flexShrink: 0, boxShadow: '0 6px 16px rgba(6,182,212,0.3)' }}>
                            D{day.dayNumber}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 800, fontSize: 16 }}>{day.theme || `Day ${day.dayNumber}`}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {day.date}{day.dailyCost ? ` · ${currency}${day.dailyCost.toLocaleString()}` : ''}
                            </div>
                          </div>
                          {day.weather && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-secondary)', padding: '4px 10px', background: 'var(--input-bg)', borderRadius: 999, border: '1px solid var(--border)' }}>
                              <Thermometer size={12} /> {day.weather.tempC}°C · {day.weather.condition}
                              {day.weather.rain && <span style={{ color: '#3B82F6', marginLeft: 2 }}>☔</span>}
                            </div>
                          )}
                        </div>

                        {/* Hotel */}
                        {day.hotel && (() => {
                          const hotelMapQuery = encodeURIComponent((day.hotel.name || 'Hotel') + ', ' + (day.hotel.address || ''))
                          const hotelMapLink = `https://www.google.com/maps/search/?api=1&query=${hotelMapQuery}`
                          return (
                            <div style={{ marginBottom: 12, padding: '10px 14px', background: 'var(--hotel-bg)', borderLeft: '3px solid var(--hotel-border)', borderRadius: '0 10px 10px 0' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span>🏨</span>
                                <strong style={{ fontSize: 13 }}>{day.hotel.name}</strong>
                                {day.hotel.rating && <span style={{ fontSize: 11, color: '#F59E0B' }}>⭐ {day.hotel.rating}</span>}
                                {day.hotel.pricePerNight && <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>{currency}{day.hotel.pricePerNight}/night</span>}
                              </div>
                              {day.hotel.address && (
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  📍 {day.hotel.address}
                                  <a href={hotelMapLink} target="_blank" rel="noreferrer" style={{ color: 'var(--cyan)', fontSize: 11, fontWeight: 700, marginLeft: 4 }}>[Map]</a>
                                </div>
                              )}
                              {day.hotel.bookingLink && (
                                <a href={day.hotel.bookingLink} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--cyan)', marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <ExternalLink size={10} /> Book now
                                </a>
                              )}
                            </div>
                          )
                        })()}

                        {/* Activities */}
                        {day.activities?.map((act: Activity, ai: number) => (
                          <div key={ai} style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
                            <div style={{ width: 48, flexShrink: 0, textAlign: 'right', paddingTop: 8 }}>
                              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>
                                {act.startTime ? (() => {
                                  const s = String(act.startTime).trim()
                                  if (/^\d{1,2}:\d{2}\s*(AM|PM)?$/i.test(s)) return s
                                  if (/^\d{1,2}:\d{2}$/.test(s)) { const [h, m] = s.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}` }
                                  try { const d = new Date(s); if (!isNaN(d.getTime())) return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); } catch { }
                                  return s
                                })() : ''}
                              </span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--grad-primary)', flexShrink: 0, marginTop: 10, boxShadow: '0 0 6px rgba(6,182,212,0.5)' }} />
                              <div style={{ width: 2, flex: 1, background: 'var(--border)', marginTop: 3 }} />
                            </div>
                            <div style={{ flex: 1, padding: '10px 14px', background: 'var(--bg-white)', border: '1px solid var(--border)', borderRadius: 12, marginBottom: 2 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontWeight: 700, fontSize: 13 }}>{act.name}</span>
                                {act.cost !== undefined && (
                                  <span style={{ fontSize: 12, fontWeight: 700, color: act.cost === 0 ? 'var(--green)' : 'var(--text-primary)' }}>
                                    {act.cost === 0 ? 'Free' : `${currency}${act.cost.toLocaleString()}`}
                                  </span>
                                )}
                              </div>
                              {act.address && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                                  <MapPin size={10} /> {act.address}
                                  {act.googleMapsLink && <a href={act.googleMapsLink} target="_blank" rel="noreferrer" style={{ color: 'var(--cyan)', marginLeft: 4 }}><ExternalLink size={9} /></a>}
                                </div>
                              )}
                              {act.description && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 6, lineHeight: 1.5 }}>{act.description}</p>}
                              {act.transitToNext?.needsBuffer && (
                                <div style={{ fontSize: 11, color: '#F59E0B', marginTop: 4 }}>🚗 Rush hour: {act.transitToNext.travelMinutes} min buffer</div>
                              )}
                            </div>
                          </div>
                        ))}

                        {/* Meals */}
                        {day.meals && day.meals.length > 0 && (
                          <div style={{ marginLeft: 60, display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                            {day.meals.map((m, mi) => (
                              <div key={mi} style={{ fontSize: 12, padding: '6px 12px', background: 'var(--input-bg)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 6, border: '1px solid var(--border)' }}>
                                <Utensils size={11} color="var(--orange)" />
                                <span style={{ fontWeight: 600 }}>{m.type}:</span> {m.restaurant}
                                {m.estimatedCost && <span style={{ marginLeft: 'auto', color: 'var(--green)', fontWeight: 600 }}>{currency}{m.estimatedCost}</span>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* FIX 1: Client-side PDF download at bottom */}
                <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'center' }}>
                  <button onClick={handleDownloadPdf} className="pdf-download-btn">
                    <Download size={16} /> Download PDF
                  </button>
                  <button onClick={() => navigate('/itinerary', { state: { view: 'detail', itinerary: itineraryResult } })}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--grad-primary)', color: 'white', border: 'none', borderRadius: 12, padding: '12px 24px', fontSize: 14, fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 16px rgba(6,182,212,0.35)' }}>
                    <ExternalLink size={16} /> Open Full Itinerary Page
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
