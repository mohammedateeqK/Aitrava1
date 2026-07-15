// ─────────────────────────────────────────────────────────────────────────────
// OrchTravelAI — Travel API Service
// Connects the React frontend to n8n webhook workflows
// ─────────────────────────────────────────────────────────────────────────────
import { supabase } from '../lib/supabase'

// ── Endpoint Configuration ──────────────────────────────────────────────────
const N8N_DIRECT_URL =
  import.meta.env.VITE_N8N_DIRECT_URL ||
  'https://n8n-68173140252.europe-west1.run.app/webhook/travel-assistant'

const WEBHOOK_FALLBACK_URL =
  import.meta.env.VITE_WEBHOOK_URL ||
  'https://travelproxy-uojp5qxwyq-uc.a.run.app'

const N8N_BASE =
  import.meta.env.VITE_N8N_BASE_URL ||
  'https://n8n-68173140252.europe-west1.run.app'

const CUSTOM_WORKFLOW_KEY = 'aitravelo_custom_workflow_url'

/** Get the user-configured workflow URL, or null if using default */
export function getWorkflowUrl(): string | null {
  return localStorage.getItem(CUSTOM_WORKFLOW_KEY)
}

/** Set a custom workflow URL */
export function setWorkflowUrl(url: string) {
  localStorage.setItem(CUSTOM_WORKFLOW_KEY, url.trim())
}

/** Clear custom workflow URL (revert to default) */
export function clearWorkflowUrl() {
  localStorage.removeItem(CUSTOM_WORKFLOW_KEY)
}

/** Get the effective URL being used (custom or default) */
export function getEffectiveWorkflowUrl(): string {
  return getWorkflowUrl() || N8N_DIRECT_URL
}

// ── Types ────────────────────────────────────────────────────────────────────

export interface TravelRequest {
  message: string
  sessionId: string
  email?: string
  audioBase64?: string
  targetFlightPrice?: number
  /** Structured fields — sent alongside message for reliable entity extraction */
  originCity?: string
  destination?: string
  budget?: number
  days?: number
  groupSize?: number
  cabinClass?: 'economy' | 'business' | 'first'
}

export interface Activity {
  name: string
  type?: string
  startTime?: string
  endTime?: string
  cost?: number
  description?: string
  address?: string
  lat?: number
  lng?: number
  googleMapsLink?: string
  crowdLevel?: string
  localGuide?: {
    landmark: string
    summary: string
    culturalTip?: string
    thumbnail?: string
    wikiUrl?: string
  }
  transitToNext?: {
    travelMinutes: number
    needsBuffer: boolean
    mode?: string
    transitBuffer?: { name: string; note: string }
  }
}

export interface DayPlan {
  dayNumber: number
  date: string
  theme?: string
  dailyCost?: number
  weather?: {
    condition: string
    tempC: number
    tempF?: number
    rain: boolean
    rainPct?: number
    humidity?: number
  }
  hotel?: {
    name: string
    address?: string
    lat?: number
    lng?: number
    pricePerNight?: number
    rating?: number
    bookingLink?: string
  }
  lastMileTransit?: {
    mode: string
    departureTime?: string
    arrivalTime?: string
    totalDuration?: string
    totalDistance?: string
    displayText?: string
    googleMapsLink?: string
  }
  activities: Activity[]
  meals?: Array<{
    type: string
    restaurant: string
    cuisine?: string
    estimatedCost?: number
    address?: string
  }>
}

export interface Itinerary {
  tripId: string
  userId?: string
  userEmail?: string
  destination: string[]
  startDate?: string
  endDate?: string
  timezone?: string
  groupSize?: number
  travelStyle?: string
  totalBudget?: number
  currency?: string
  status?: string
  generatedAt?: string
  confidenceScore?: number
  budgetSummary?: {
    totalBudget: number
    totalEstimated: number
    utilization: number
    feasible: boolean
    alert?: string
    breakdown: Record<string, { total: number; perDay: number; perPersonPerDay: number }>
  }
  purchasingPower?: {
    basket: Record<string, { usd: number; local: number; currency: string }>
    dailySurvivalCost: { amount: number; currency: string; note: string }
    exchangeRate: number
    rateSummary: string
  }
  safetyInfo?: {
    score: number
    advisories: string[]
    emergencyContacts?: Record<string, string>
    travelInsuranceRecommended?: boolean
  }
  localInsights?: {
    hiddenGems?: Array<{ title: string; snippet: string; url?: string }>
    overrated?: Array<{ title: string; snippet: string; url?: string }>
    searchedFor?: string
  }
  splittingLogic?: {
    totalSharedCosts: number
    perPersonShare: number
    breakdown?: Array<{ item: string; total: number; perPerson: number }>
    settlementTable?: Array<{ person: string; paid: number; owes: number; isOwed: number }>
    note?: string
  }
  days: DayPlan[]
  flightInfo?: Array<{
    type?: 'outbound' | 'return'
    airline?: string
    flightNumber?: string
    departure?: string
    arrival?: string
    departureTime?: string
    arrivalTime?: string
    duration?: string
    price?: number
    bookingLink?: string
  }>
  /** Set by Format Response node when agent JSON output could not be parsed */
  parseError?: boolean
  rawOutput?: string
  /** Set when agent returns error instead of itinerary */
  agentFailure?: boolean
  error?: string
}

export interface TravelResponse {
  status: 'success' | 'error' | 'needs_input' | 'blocked'
  tripId?: string
  itinerary?: Itinerary
  itineraryHtml?: string
  confidenceScore?: number
  emailSent?: boolean
  pdfUrl?: string
  audioAvailable?: boolean
  purchasingPower?: any
  localInsights?: any
  response?: string
  message?: string
  googleMapsLink?: string
  ragUsed?: string
  featuresActive?: string
  generatedAt?: string
  version?: string
  voiceSummaryBase64?: string
  awaitingBudget?: boolean
  /** Fields n8n still needs from the user */
  missingFields?: string[]
  /** Quick-reply suggestions n8n wants to show */
  suggestions?: string[]
}

// ── Session Management ───────────────────────────────────────────────────────

export function getSessionId(): string {
  const key = 'aitravelo_session_id'
  let id = localStorage.getItem(key)
  if (!id) {
    id = 'session-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8)
    localStorage.setItem(key, id)
  }
  return id
}

// ── Response Normalizer ──────────────────────────────────────────────────────
// This function handles EVERY possible output shape from the n8n workflow:
//   - Direct object: { status:'success', itinerary:{...} }
//   - Array-wrapped:  [{ status:'success', itinerary:{...} }]
//   - Double-nested:  [[{ ... }]]
//   - Agent output wrapper: { output: '{"destination":...}' }
//   - Single-key string: { text: '...' }
//   - Raw string response
//   - Workflow error objects

function normalizeResponse(raw: unknown): TravelResponse {
  // Helper: try to parse JSON from a string (handles ```json blocks too)
  const tryParseJson = (s: string): unknown => {
    const stripped = s.trim()
    // Strip markdown code fences
    const block = stripped.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
    const candidate = block ? block[1].trim() : stripped
    if ((candidate.startsWith('{') && candidate.endsWith('}')) ||
        (candidate.startsWith('[') && candidate.endsWith(']'))) {
      try { return JSON.parse(candidate) } catch { /* fall through */ }
    }
    return null
  }

  // 1. Unwrap n8n array envelope → take first item (handles [[...]] too)
  let data: unknown = raw
  while (Array.isArray(data) && data.length > 0) {
    data = data[0]
  }

  // 2. Unwrap n8n's agent output wrapper: { output: '...' }
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>
    // Agent nodes return { output: '<json string>' }
    if (typeof obj.output === 'string' && Object.keys(obj).length <= 3) {
      const parsed = tryParseJson(obj.output)
      if (parsed && typeof parsed === 'object') data = parsed
    }
    // Single-key object where value is a JSON string
    const vals = Object.values(obj)
    if (vals.length === 1 && typeof vals[0] === 'string') {
      const parsed = tryParseJson(vals[0])
      if (parsed !== null) data = parsed
    }
  }

  // 3. If data is still a plain string, try to parse it as JSON
  if (typeof data === 'string') {
    const parsed = tryParseJson(data)
    if (parsed !== null) data = parsed
    else {
      // It's a plain text response — show it directly
      return { status: 'success', response: data }
    }
  }

  // 4. Must be an object at this point
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { status: 'error', message: 'Received unexpected response format from the workflow.' }
  }

  const obj = data as Record<string, unknown>

  // 5. Detect workflow-level errors (from any node that throws or returns error)
  const isError = obj.status === 'error' ||
    typeof obj.error === 'string' ||
    typeof obj.errorMessage === 'string' ||
    typeof obj.error_message === 'string'

  if (isError) {
    const errMsg = (obj.error || obj.errorMessage || obj.error_message || obj.message || 'The workflow encountered an error.') as string
    return { status: 'error', message: errMsg, response: errMsg }
  }

  // 6. Detect "missing destination" error from Parse Memory node
  if (obj.error === 'missing_destination' || (typeof obj.message === 'string' && (obj.message as string).includes('specify your travel destination'))) {
    return {
      status: 'needs_input',
      message: (obj.message as string) || 'Please specify your travel destination.',
      response: (obj.message as string) || 'Please specify your travel destination.',
    }
  }

  // 7. Build the normalized response — spread everything the workflow sends
  const normalized: TravelResponse = { ...(obj as any) }
  if (!normalized.status) normalized.status = 'success'

  // 8. Preserve the awaitingBudget flag from Ask Budget node
  if (obj.awaitingBudget) normalized.awaitingBudget = true

  // 9. Map all known HTML key variants → itineraryHtml
  const htmlKeys = ['itineraryHtml', 'email_html', 'emailHtml', 'html', 'htmlOutput', 'itinerary_html', 'emailBody']
  for (const key of htmlKeys) {
    if (obj[key] && typeof obj[key] === 'string') { normalized.itineraryHtml = obj[key] as string; break }
  }

  // 10. Map all text key variants → response
  if (!normalized.response) {
    for (const key of ['text', 'markdown', 'content', 'output', 'reply', 'answer']) {
      if (obj[key] && typeof obj[key] === 'string') { normalized.response = obj[key] as string; break }
    }
  }

  // 11. Parse itinerary if it arrived as a JSON string
  if (typeof normalized.itinerary === 'string') {
    try { normalized.itinerary = JSON.parse(normalized.itinerary as unknown as string) } catch { /* ignore */ }
  }

  // 12. If itinerary exists, check for agent errors embedded inside it
  if (normalized.itinerary) {
    const itin = normalized.itinerary as any

    // 12a. Agent returned {"error":"missing_destination"} which Format Response wrapped in itinerary shell
    if (itin.error === 'missing_destination' || itin.agentFailure ||
        (itin.destination?.[0] === 'Unknown' && (!Array.isArray(itin.days) || itin.days.length === 0))) {
      return {
        status: 'needs_input',
        message: itin.message || 'I couldn\'t find a destination in your message. Where would you like to travel?',
        response: itin.message || 'I couldn\'t find a destination in your message. Where would you like to travel?',
      }
    }

    // 12b. Agent hit parseError or maxIterations with empty output
    if (itin.parseError) {
      normalized.response = itin.rawOutput || normalized.response || 'The AI had trouble generating your itinerary. Please try again.'
      return normalized
    }

    // 12c. Itinerary exists but days array is empty — partial success
    if (!Array.isArray(itin.days) || itin.days.length === 0) {
      if (!normalized.response && !normalized.message) {
        normalized.response = 'Your trip plan was generated but the day-by-day details are incomplete. Please try again with a clearer destination and budget.'
      }
    }
  }

  // 13. Ensure needs_input returns something displayable
  if (normalized.status === 'needs_input' && !normalized.response && !normalized.message) {
    normalized.response = "I need a bit more information to plan your trip. Could you provide more details?"
  }

  // 14. Final fallback response text for success
  if (!normalized.response && normalized.status === 'success') {
    normalized.response = normalized.itineraryHtml
      ? ''
      : normalized.googleMapsLink
      ? 'Here is the route I found for your trip!'
      : normalized.itinerary
      ? ''   // Will be rendered as structured card in PlanPage
      : 'Your request has been processed.'
  }

  return normalized
}


// ── Main Travel Query ────────────────────────────────────────────────────────

export async function sendTravelQuery(req: TravelRequest): Promise<TravelResponse> {
  const body = JSON.stringify({
    message: req.message,
    sessionId: req.sessionId,
    email: req.email || '',
    audioBase64: req.audioBase64 || '',
    targetFlightPrice: req.targetFlightPrice || null,
    // Structured fields for reliable entity extraction in Normalize Input node
    originCity: req.originCity || undefined,
    destination: req.destination || undefined,
    budget: req.budget || undefined,
    days: req.days || undefined,
    groupSize: req.groupSize || undefined,
    cabinClass: req.cabinClass || undefined,
  })

  const headers: HeadersInit = { 'Content-Type': 'application/json', 'Accept': 'application/json' }

  const isDev = import.meta.env.DEV
  const customUrl = getWorkflowUrl()

  const urlsToTry: string[] = customUrl
    ? [customUrl]                               // User-configured URL takes priority
    : isDev
      ? ['/api/travel']                          // Dev proxy
      : [N8N_DIRECT_URL, WEBHOOK_FALLBACK_URL]   // Production defaults

  let lastError: Error = new Error('Could not connect to the AI workflow.')

  for (const url of urlsToTry) {
    // 180s timeout — the agent calls 9 tools sequentially + quality judge + potential replan
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 180_000)
    try {
      const res = await fetch(url, { method: 'POST', headers, body, signal: controller.signal })

      if (!res.ok) {
        const bodyText = await res.text().catch(() => res.statusText)
        let hint = ''
        if (res.status === 500) {
          const isTokenError = bodyText.includes('max tokens') || bodyText.includes('generation exceeded')
          hint = isTokenError
            ? '\n\n💡 The AI model hit its token limit. Try a shorter prompt or reduce the trip duration.'
            : '\n\n💡 The n8n workflow encountered an error. Check the execution logs in your n8n dashboard.'
        } else if (res.status === 404) {
          hint = '\n\n💡 Webhook not found. Verify the n8n workflow is activated and the path is /webhook/travel-assistant'
        } else if (res.status === 0 || res.status === 503) {
          hint = '\n\n💡 The n8n server may be down. Please try again in a moment.'
        }
        lastError = new Error(`Server returned HTTP ${res.status}${hint}\n\nDetails: ${bodyText.substring(0, 200)}`)
        continue
      }

      const data = await res.json()
      clearTimeout(timer)

      const normalized = normalizeResponse(data)
      return normalized

    } catch (fetchErr: unknown) {
      clearTimeout(timer)
      const msg = fetchErr instanceof Error ? fetchErr.message : String(fetchErr)
      const isAbort = fetchErr instanceof Error && fetchErr.name === 'AbortError'
      const isNetwork = msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('ECONNREFUSED')
      lastError = new Error(
        isAbort
          ? `The AI workflow timed out after 3 minutes. The n8n execution may still be running — check your n8n dashboard. Try a shorter prompt or fewer days.`
          : isNetwork
          ? `Cannot reach the AI server. Please ensure your n8n instance is running.`
          : msg
      )
    }
  }

  throw lastError
}

// ── Price Watch (F23) ────────────────────────────────────────────────────────

export interface PriceWatchRequest {
  origin: string
  destination: string
  date: string
  targetPrice: number
  currency: string
  userEmail: string
}

export async function startPriceWatch(req: PriceWatchRequest): Promise<{ status: string; message: string }> {
  const isDev = import.meta.env.DEV
  const url = isDev ? '/api/price-watch' : `${N8N_BASE}/webhook/price-watch`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...req,
      checkCount: 0,
      maxChecks: 14,
      bestPriceSeen: 999999,
    }),
  })

  if (!res.ok) throw new Error(`Price watch failed: HTTP ${res.status}`)
  return res.json()
}

// ── Calendar Sync (F22) ─────────────────────────────────────────────────────

export async function triggerCalendarSync(tripId: string, email: string): Promise<string> {
  const isDev = import.meta.env.DEV
  const url = isDev
    ? `/api/calendar-sync?tripId=${tripId}&email=${email}`
    : `${N8N_BASE}/webhook/calendar-sync?tripId=${tripId}&email=${email}`

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Calendar sync failed: HTTP ${res.status}`)
  return res.text()
}

// ── Storage Helpers ──────────────────────────────────────────────────────────

export async function storeItinerary(data: TravelResponse, email?: string) {
  try {
    const history = getTripHistory()
    const entry = {
      ...data,
      id: data.tripId || data.generatedAt || Date.now().toString(),
      userEmail: email,
      storedAt: new Date().toISOString(),
    }
    const updated = [entry, ...history].slice(0, 20)
    localStorage.setItem('aitravelo_trip_history', JSON.stringify(updated))
    localStorage.setItem('aitravelo_last_itinerary', JSON.stringify(data))

    if (email) {
      const { data: userData } = await supabase.auth.getSession()
      if (userData.session) {
        const dest = data.itinerary?.destination?.[0] ||
          (data.response?.split('\n')[0]?.replace(/[#*]/g, '').trim() || 'My Trip')

        await supabase
          .from('itineraries')
          .insert({
            user_id: userData.session.user.id,
            user_email: email,
            destination: dest,
            plan: data,
            created_at: new Date().toISOString(),
          })
      }
    }
  } catch (e) {
    console.error('Failed to store itinerary', e)
  }
}

export async function fetchHistoryFromSupabase(): Promise<TravelResponse[]> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return getTripHistory()

    const { data, error } = await supabase
      .from('itineraries')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(20)

    if (error || !data) return getTripHistory()
    return data.map((row: any) => row.plan as TravelResponse)
  } catch {
    return getTripHistory()
  }
}

export function getTripHistory(): TravelResponse[] {
  try {
    const raw = localStorage.getItem('aitravelo_trip_history')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function getStoredItinerary(): TravelResponse | null {
  try {
    const raw = localStorage.getItem('aitravelo_last_itinerary')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearTripHistory() {
  localStorage.removeItem('aitravelo_trip_history')
  localStorage.removeItem('aitravelo_last_itinerary')
}

/** Delete a single trip by tripId from localStorage + Supabase */
export async function deleteTrip(tripId: string): Promise<void> {
  // Remove from localStorage
  const history = getTripHistory()
  const updated = history.filter(t => {
    const id = (t as any).id || t.tripId || ''
    return id !== tripId
  })
  localStorage.setItem('aitravelo_trip_history', JSON.stringify(updated))

  // If the last itinerary matches, clear it too
  const last = getStoredItinerary()
  if (last && ((last as any).id === tripId || last.tripId === tripId)) {
    localStorage.removeItem('aitravelo_last_itinerary')
  }

  // Remove from Supabase
  try {
    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
      await supabase
        .from('itineraries')
        .delete()
        .eq('user_id', session.user.id)
        .filter('plan->>tripId', 'eq', tripId)
    }
  } catch (e) {
    console.error('Failed to delete trip from Supabase', e)
  }
}
