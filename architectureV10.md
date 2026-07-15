# OrchTravelAI — Complete Technical Architecture v11.0
### Node-Orchestrated Agentic Travel Planning System

**Version:** 11.0 — Production-Ready (Synced to V11.json + Frontend)
**Stack:** React + Vite · n8n · Gemini 2.5 Flash · PostgreSQL · Supabase · Google APIs
**Features:** Advanced Routing, Quality Gates, Asynchronous Background Pipelines (Price Watch, Calendar Sync, Disruption Monitoring)
**Date:** May 2026

---

## 0. PROJECT STRUCTURE

```
Aitravelo/
├── src/
│   ├── App.tsx                        # React Router (6 routes)
│   ├── main.tsx                       # Vite entry point
│   ├── index.css                      # Global design system (CSS variables)
│   ├── lib/
│   │   └── supabase.ts                # Supabase client config
│   ├── services/
│   │   └── travelApi.ts               # All n8n communication + types
│   ├── pages/
│   │   ├── LandingPage.tsx            # Marketing page (/)
│   │   ├── PlanPage.tsx               # AI chat interface (/plan)
│   │   ├── ItineraryPage.tsx          # Full itinerary renderer (/itinerary)
│   │   ├── DashboardPage.tsx          # Trip history (/dashboard)
│   │   ├── LoginPage.tsx              # Supabase auth (/login)
│   │   └── SignupPage.tsx             # Supabase auth (/signup)
│   └── components/
│       ├── Navbar.tsx                 # Top nav (LandingPage)
│       ├── Hero.tsx                   # Hero section (LandingPage)
│       ├── Features.tsx               # Feature cards (LandingPage)
│       ├── Agents.tsx                 # Agent showcase (LandingPage)
│       ├── VoiceSection.tsx           # Voice demo (LandingPage)
│       ├── Workflow.tsx               # Workflow visual (LandingPage)
│       ├── Footer.tsx                 # Footer (LandingPage)
│       ├── WorkflowSettingsModal.tsx   # Custom webhook URL config
│       ├── ProfileSettingsModal.tsx    # User profile settings
│       └── ThemeSettingsModal.tsx      # Theme switcher
├── vite.config.ts                     # Dev proxy + build config
├── V11.json                           # Core n8n workflow export
└── architectureV10.md                 # This document
```

---

## 1. FRONTEND → n8n COMMUNICATION

### 1.1 Endpoint Configuration

```
┌───────────────────────────────────────────────────────────────┐
│ DEV MODE (npm run dev)                                        │
│                                                               │
│  Browser → POST /api/travel                                   │
│         ↓ (Vite proxy)                                        │
│  Rewrite → POST /webhook/travel-assistant                     │
│         ↓                                                     │
│  Target: https://n8n-68173140252.europe-west1.run.app         │
│                                                               │
│  ⚠ IMPORTANT: /webhook/ = activated workflow (PRODUCTION)     │
│               /webhook-test/ = n8n editor open (TEST ONLY)    │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│ PRODUCTION MODE                                               │
│                                                               │
│  Browser → POST direct to N8N_DIRECT_URL                      │
│  Fallback → POST to WEBHOOK_FALLBACK_URL (Cloud Run proxy)    │
└───────────────────────────────────────────────────────────────┘
```

**URLs defined in `travelApi.ts`:**
| Variable | URL | Purpose |
|---|---|---|
| `N8N_DIRECT_URL` | `https://n8n-68173140252.europe-west1.run.app/webhook/travel-assistant` | Primary production endpoint |
| `WEBHOOK_FALLBACK_URL` | `https://travelproxy-uojp5qxwyq-uc.a.run.app` | Fallback proxy |
| `N8N_BASE` | `https://n8n-68173140252.europe-west1.run.app` | Base for Price Watch, Calendar endpoints |
| Custom URL | User-set via `WorkflowSettingsModal` | Stored in localStorage |

### 1.2 Request Format

```typescript
// Frontend sends this JSON body to the webhook:
{
  message: string,      // User's text + optional sidebar context
  sessionId: string,    // Persistent per-browser (localStorage)
  email: string,        // Optional — for itinerary email
  audioBase64: string,  // Optional — voice input (base64 WebM)
  targetFlightPrice: number | null,  // Optional — for Price Watch
  // Structured fields (sent alongside message for reliable entity extraction):
  originCity?: string,
  budget?: number,
  days?: number,
  groupSize?: number,
  cabinClass?: 'economy' | 'business' | 'first'
}
```

### 1.3 Timeout & Retry Strategy

```
Request timeout:  180 seconds (3 min)
Reason:           Agent calls 9 tools sequentially (~15s each) + Quality Judge + potential Replan
URL fallback:     Tries N8N_DIRECT_URL first, then WEBHOOK_FALLBACK_URL
AbortController:  Used for clean timeout (not hanging connections)
```

---

## 2. n8n RESPONSE FORMAT — ALL POSSIBLE SHAPES

The webhook can return data in **5 different shapes** depending on which node path was taken:

### 2.1 Status: `needs_input` (Ask Budget / Parse Memory)

```json
{
  "status": "needs_input",
  "response": "I'd love to plan your trip! What's your total budget?",
  "awaitingBudget": true          // ← Only from Ask Budget node
}
```
**Frontend behavior:** Show response in chat bubble + generate smart suggestion chips.

### 2.2 Status: `blocked` (Content Moderation)

```json
{
  "status": "blocked",
  "response": "I can only help with travel planning. Please rephrase."
}
```
**Frontend behavior:** Show error-styled chat bubble (red border, ⚠️ icon).

### 2.3 Status: `success` with itinerary (Full Flow)

```json
{
  "status": "success",
  "tripId": "trip_1746542718403",
  "itinerary": {
    "destination": ["Manali"],
    "startDate": "2026-05-10",
    "endDate": "2026-05-12",
    "currency": "INR",
    "totalBudget": 20000,
    "groupSize": 2,
    "travelStyle": "standard",
    "confidenceScore": 78,
    "days": [
      {
        "dayNumber": 1,
        "date": "2026-05-10",
        "theme": "Arrival & Old Manali",
        "weather": { "condition": "Cool and pleasant", "tempC": 15, "rain": false },
        "activities": [{ "name": "Hadimba Temple", "startTime": "...", "cost": 0, ... }],
        "meals": [{ "type": "Lunch", "restaurant": "...", "estimatedCost": 400 }],
        "hotel": { "name": "The Himalayan", "pricePerNight": 2500, "rating": 4.5 },
        "dailyCost": 4500
      }
    ],
    "safetyInfo": { "score": 8, "advisories": ["Carry warm clothes"] },
    "budgetSummary": { "breakdown": { "accommodation": { "total": 7500, "perDay": 2500 } } },
    "localInsights": { "hiddenGems": [{ "title": "Jogini Falls", "snippet": "..." }] }
  },
  "confidenceScore": 78,
  "emailSent": true,
  "pdfUrl": "https://...",
  "audioAvailable": true,
  "googleMapsLink": "https://..."
}
```

### 2.4 Status: `success` with agent failure (Format Response fallback)

```json
{
  "status": "success",
  "itinerary": {
    "destination": ["Unknown"],
    "days": [],
    "parseError": true,
    "agentFailure": true,
    "error": "missing_destination"
  }
}
```
**Frontend behavior:** Normalizer detects `destination=["Unknown"] && days=[]`, routes to `needs_input` with destination suggestions.

### 2.5 Status: `error` (Workflow exception)

```json
{
  "status": "error",
  "message": "Google Maps API error: REQUEST_DENIED"
}
```
**Frontend behavior:** Show error bubble with the exact workflow error message.

---

## 3. RESPONSE NORMALIZER (`normalizeResponse`)

The normalizer in `travelApi.ts` handles all edge cases from n8n:

```
Step 1:  Unwrap arrays (handles [[{...}]] from n8n)
Step 2:  Unwrap {output:'...'} agent wrapper
Step 3:  Parse JSON strings (including ```json``` fences)
Step 4:  Detect workflow errors (status=error, error=string)
Step 5:  Detect missing_destination at top level
Step 6:  Spread all fields into TravelResponse
Step 7:  Preserve awaitingBudget flag
Step 8:  Map HTML key variants → itineraryHtml
Step 9:  Map text key variants → response
Step 10: Parse itinerary if it's a JSON string
Step 11: Detect errors INSIDE itinerary object:
         - error="missing_destination" → needs_input
         - agentFailure=true → needs_input
         - destination=["Unknown"] + days=[] → needs_input
         - parseError=true → show raw text
Step 12: Fallback: days=[] → "incomplete" message
```

---

## 4. PLANPAGE — INTERACTIVE CHAT UI

### 4.1 State Management

```typescript
// Core state (all in PlanPage.tsx via useState)
msgs: Msg[]             // Chat history
input: string           // Current text input
isLoading: boolean      // Waiting for webhook response
loadingStage: number    // Cycles 0-9 for loading animation
destination: string     // Sidebar field (synced from chat NLP)
budget: string          // Sidebar field (synced from chat NLP)
startDate: string       // Sidebar date picker
endDate: string         // Sidebar date picker
email: string           // Optional email for itinerary delivery
activeTags: string[]    // Travel style tags (Adventure, Culture, etc.)
isListening: boolean    // Voice recording active
voiceTranscript: string // Real-time STT transcript
sessionId: string       // From getSessionId() — persistent in localStorage
```

### 4.2 Message Flow

```
User types "plan a trip to Goa for 2 people budget 50000"
  ↓
1. NLP Extraction (frontend-side):
   - Destination regex → "Goa" → setDestination("Goa")
   - Budget regex → "50000" → setBudget("50000")
   - Duration regex → sets endDate
   - Tags regex → activates matching style tags
  ↓
2. buildMessage() assembles the payload:
   - Uses raw user text as base
   - Only appends sidebar values NOT already in the text
   - Format: "plan a trip to Goa... (budget ₹50000, from 6 May to 9 May)"
  ↓
3. sendTravelQuery() sends POST to /api/travel
  ↓
4. Loading stages cycle every 3s:
   💱 Exchange rates → 🌤️ Weather → 💰 Budget → 🏨 Hotels
   → 🛡️ Safety → 📖 Wikipedia → 💬 Reddit → ✈️ Flights
   → 🗺️ Maps → ⚖️ Quality check
  ↓
5. Response arrives → normalizeResponse() → status routing:
   - needs_input → Show question + suggestion chips
   - blocked → Show error bubble
   - error → Show error bubble with workflow message
   - success + itinerary → Show summary + "View Full Itinerary" button
```

### 4.3 Suggestion Chips

Generated by `detectSuggestions()` based on:

| Trigger | Chips Generated |
|---|---|
| `awaitingBudget: true` flag | ₹30K, ₹60K, ₹1L, ₹2L, $500, $1K, $2K, €1.5K |
| Text contains "budget" | Same currency chips |
| Text contains "destination" | Goa, Manali, Jaipur, Kerala, Bali, Paris, Bangkok, Dubai |
| Text contains "how many days" | 3, 5, 7, 10, 14 days |
| Text contains "origin"/"from" | Delhi, Mumbai, Bangalore, Hyderabad, Chennai, Kolkata |
| Text contains "travel style" | Adventure, Culture, Beach, Luxury, Family |
| Text contains "how many people" | Solo, 2 people, 3-4 people, 5+ people |

### 4.4 Voice Input

```
Web Speech API (SpeechRecognition)
  - Language: en-IN
  - Continuous: true
  - Interim results shown live in UI
  - On final transcript → auto-sends to webhook
  - Visual: Pulsing red bars + "Listening..." label
```

---

## 5. ITINERARY PAGE — STRUCTURED RENDERING

### 5.1 Data Source

```typescript
// Passed via React Router navigation state:
navigate('/itinerary', { state: { view: 'detail', itinerary: result } })

// ItineraryPage reads:
const { state } = useLocation()
const data = state?.itinerary || getStoredItinerary()  // fallback to localStorage
```

### 5.2 Tabs & Sections

| Tab | Content | Source Field |
|---|---|---|
| 📅 Day by Day | Timeline cards for each day | `itinerary.days[]` |
| 💰 Budget | Category breakdown + utilization bar | `itinerary.budgetSummary` |
| 🔍 Insights | Hidden gems + overrated spots (Reddit) | `itinerary.localInsights` |
| 📄 Raw HTML | Only if `itineraryHtml` exists (rare) | `itineraryHtml` |

### 5.3 Day Card Structure

```
┌─ Day 1 — 2026-05-10 ─────────────────────────────┐
│ Theme: "Arrival & Old Manali"                      │
│ 🌤️ Cool and pleasant, 15°C                        │
│                                                    │
│ ┌─ Activity ───────────────────────────────────┐  │
│ │ 🕐 09:00-11:00  Hadimba Temple               │  │
│ │ 📍 Old Manali Road  [View Map]               │  │
│ │ 💰 Free                                      │  │
│ │ 📖 Built in 1553, dedicated to Hidimba Devi  │  │
│ └──────────────────────────────────────────────┘  │
│                                                    │
│ 🍽️ Lunch: Johnson's Cafe — ₹400                   │
│ 🍽️ Dinner: Chopsticks — ₹500                      │
│                                                    │
│ ┌─ Hotel ──────────────────────────────────────┐  │
│ │ 🏨 The Himalayan  ⭐4.5  ₹2,500/night       │  │
│ └──────────────────────────────────────────────┘  │
│                                                    │
│ 💰 Daily Cost: ₹4,500                             │
└────────────────────────────────────────────────────┘
```

---

## 6. TYPE SYSTEM

All types are in `src/services/travelApi.ts`:

```typescript
TravelRequest  → { message, sessionId, email?, audioBase64?, targetFlightPrice?,
                    originCity?, budget?, days?, groupSize?,
                    cabinClass?: 'economy'|'business'|'first' }
TravelResponse → { status, tripId?, itinerary?, confidenceScore?, emailSent?,
                    pdfUrl?, audioAvailable?, response?, message?, googleMapsLink?,
                    awaitingBudget?, suggestions?, missingFields?,
                    purchasingPower?, localInsights?, ragUsed?, featuresActive?,
                    generatedAt?, version?, voiceSummaryBase64?, itineraryHtml? }
Itinerary      → { tripId, destination[], days[], startDate?, endDate?,
                    totalBudget?, currency?, groupSize?, travelStyle?,
                    confidenceScore?, budgetSummary?, purchasingPower?,
                    safetyInfo?, localInsights?, splittingLogic?,
                    flightInfo?: Array<{type?, airline?, flightNumber?, ...}>,
                    parseError?, rawOutput?, agentFailure?, error? }
DayPlan        → { dayNumber, date, theme?, weather?, hotel?, activities[],
                    meals?, dailyCost?, lastMileTransit? }
Activity       → { name, startTime?, endTime?, cost?, address?,
                    googleMapsLink?, description?, localGuide?, transitToNext? }
```

---

## 7. n8n WORKFLOW — NODE EXECUTION ORDER (V11 CORE)

```
                    ┌──────────────┐
                    │ Chat Trigger │ (n8n editor test)
                    └──────┬───────┘
                           │
┌──────────┐        ┌──────▼──────┐
│ Webhook  │────────│ Normalize   │
│ (POST)   │        │ Input       │
└──────────┘        └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Voice IF    │──── True → Decode Audio → Gemini STT ──┐
                    └──────┬──────┘                                        │
                           │ False                                         │
                    ┌──────▼──────┐◄───────────────────────────────────────┘
                    │ Sentiment   │
                    │ Analysis    │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Gemini      │
                    │ Moderation  │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Safe Mod.   │
                    │ Parse       │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Moderation  │──── Flagged → Blocked Response → Source Switch → Respond
                    │ IF          │
                    └──────┬──────┘
                           │ Safe
                    ┌──────▼──────┐
                    │ Entity      │  (extracts: destination, budget, days,
                    │ Extraction  │   groupSize, origin, currency, style)
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Budget Gate │──── budget=0 → Ask Budget → Source Switch → Respond
                    │ IF          │
                    └──────┬──────┘
                           │ budget > 0
                    ┌──────▼──────┐
                    │ PG GET      │  (fetch session_memory from PostgreSQL)
                    │ Memory      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Parse       │  (builds structured prompt for agent,
                    │ Memory      │   includes IATA codes, coordinates,
                    └──────┬──────┘   if !dest → returns missing_destination)
                           │
               ┌───────────▼───────────┐
               │ Supervisor Agent      │ (Google Gemini LLM)
               │ ┌─────────────────┐   │
               │ │ 9 Tool Nodes    │   │
               │ │ + Buffer Memory │   │
               │ └─────────────────┘   │
               └───────────┬───────────┘
                           │
                    ┌──────▼──────┐
                    │ Format      │  (parses agent JSON output)
                    │ Response    │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Quality     │  (Validates LLM Response output structure)
                    │ Judge       │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Parse       │
                    │ Quality     │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Quality     │──── Failed Quality → Replan Set → Agent
                    │ Gate IF     │
                    └──────┬──────┘
                           │ Passed Quality
                    ┌──────▼──────┐
                    │ Day 1       │  (generates spoken briefing script)
                    │ Briefing    │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Google Cloud│
                    │ TTS         │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Decode MP3  │
                    │ Binary      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Prepare HTML│
                    │ Binary      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Gotenberg   │
                    │ Request     │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Merge Binary│
                    │ Data        │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Gmail Send  │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Log Agent   │
                    │ Execution   │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Memory      │
                    │ Update      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ PG SET      │
                    │ Memory      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ PostgreSQL  │
                    │ INSERT      │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │ Source      │  Webhook path → Respond to Webhook
                    │ Switch      │  Chat path → Chat End
                    └─────────────┘
```

### 7.1 The 9 Agent Tools

| # | Tool Name | External API | Fallback |
|---|---|---|---|
| 1 | `Exchange_Rate_Tool` | ExchangeRate-API v6 | Hardcoded rate table |
| 2 | `Weather_Forecast_Tool` | — | Built-in city weather DB |
| 3 | `Budget_Calculator_Tool` | — | Pure calculation |
| 4 | `Hotel_Search_Tool` | Google Places API | Hardcoded hotel DB per city |
| 5 | `Safety_Check_Tool` | — | Built-in safety DB per city |
| 6 | `Wikipedia_Cultural_Tool` | Wikipedia REST API | Error message |
| 7 | `Reddit_Sentiment_Tool` | Tavily Search API | Generic travel tips |
| 8 | `Flight_Search_Tool` | SerpApi (Google Flights) | Error message |
| 9 | `Google_Maps_Routes_Tool` | Google Distance Matrix | Estimated 25km/35min |

---

## 8. BACKGROUND ASYNCHRONOUS PIPELINES

The workflow includes advanced automated background monitoring tasks.

### 8.1 Active Trip & Disruption Monitoring
- **Trigger:** `Cron Trigger` (Scheduled intervals).
- **Flow:** 
  `Fetch Active Trips` → `Has Active Trips IF` → `Split In Batches` → `Weather Forecast` → `Disruption Detector` → `Needs Replan IF`.
- **Action:** If disruptions are detected, it triggers `Trigger Main Workflow Replan` and alerts users via `Send Replan Notification`. It then proceeds to `Update Weather Check`.

### 8.2 Calendar Synchronization
- **Trigger:** `Calendar Sync Webhook`
- **Flow:** 
  Acknowledges immediately via `Respond Immediately`, validates via `HMAC Verify`, then `Fetch Trip from DB` → `Trip Found IF`.
- **Action:**
  If found, runs `Parse Itinerary` → `Calendar Event Formatter` → `Split Out Events` → `Rate Limit Delay` → `Create Calendar Event` using Google Calendar API → `Update Calendar Synced`.
  If not found, it runs `Trip Not Found Log`.

### 8.3 Price Watch Loop
- **Trigger:** `Price Watch Webhook`
- **Flow:** 
  `Respond Watching` → `Max Checks IF`.
- **Action:**
  - If max checks reached: `Expired Email`.
  - If ongoing: `Wait 24 Hours` → `Store Price Watch Context` → `SerpApi Flight Search` → `Price Check` → `Price Hit IF`.
  - If target price hit: `Price Alert Email`.
  - If not hit: `Self Webhook Loop` (Re-triggers the webhook).

### 8.4 Global Error Handling
- **Trigger:** `Error Trigger`
- **Flow:** `Format Error` → `Log Error to DB` → `Alert Email`.

---

## 9. DESIGN SYSTEM (CSS Variables)

All defined in `src/index.css`:

```css
/* ── Light Mode (Default :root) ── */
--bg: #F8FAFC              /* Page background */
--bg-white: #FFFFFF         /* Card/surface backgrounds */
--card-bg: #FFFFFF          /* Card backgrounds */
--text-primary: #0F172A     /* Primary text */
--text-secondary: #475569   /* Secondary text */
--text-muted: #94A3B8       /* Muted/hint text */
--border: #E2E8F0           /* Borders */
--input-bg: #F8FAFC         /* Input fields */
--cyan: #06B6D4             /* Primary accent */
--purple: #8B5CF6           /* Secondary accent */
--green: #10B981            /* Success/active */
--red: #EF4444              /* Error accent */
--orange: #F97316           /* Warning */
--grad-primary: linear-gradient(135deg, #06B6D4, #8B5CF6)  /* Primary gradient */
--nav-bg: rgba(255,255,255,0.92)  /* Navbar glassmorphism */
```

**Font:** Inter + Outfit (Google Fonts)
**Themes:** 5 total — Light (default), Dark, Midnight, Ocean, Forest (switchable via ThemeSettingsModal)

---

## 10. ROUTING

| Route | Page | Auth Required | Data Source |
|---|---|---|---|
| `/` | LandingPage | No | Static |
| `/plan` | PlanPage | No | n8n webhook + localStorage |
| `/itinerary` | ItineraryPage | No | `location.state` or localStorage |
| `/dashboard` | DashboardPage | Optional | Supabase + localStorage |
| `/login` | LoginPage | No | Supabase Auth |
| `/signup` | SignupPage | No | Supabase Auth |

---

## 11. KNOWN ISSUES & WORKAROUNDS

| Issue | Root Cause | Status |
|---|---|---|
| "Incomplete day-by-day" error | n8n Entity Extraction regex fails for some phrasings → agent gets `dest=null` → returns `missing_destination` error wrapped in itinerary shell | **Fixed in frontend** — normalizer detects embedded error and routes to `needs_input` with destination chips |
| Supabase `itineraries` table missing | Table not created in Supabase yet | Non-blocking — falls back to localStorage |
| Voice input Chrome-only | Web Speech API not in Firefox/Safari | Expected — shows alert |
| Webhook timeout >3 min | Agent calling 9 APIs sequentially can exceed Cloud Run timeout | Mitigated — 180s timeout + informative error |

---

## 12. ENVIRONMENT VARIABLES

### Frontend (`.env`)
```
VITE_N8N_DIRECT_URL=https://n8n-68173140252.europe-west1.run.app/webhook/travel-assistant
VITE_WEBHOOK_URL=https://travelproxy-uojp5qxwyq-uc.a.run.app
VITE_N8N_BASE_URL=https://n8n-68173140252.europe-west1.run.app
VITE_SUPABASE_URL=<your-supabase-url>
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

### n8n (Google Cloud Run)
```
EXECUTIONS_PROCESS=main
DB_POSTGRESDB_POOL_MAX=20
N8N_PORT=5678
```

---

## 13. INFRASTRUCTURE

### 13.1 Database (Cloud SQL PostgreSQL)
```sql
-- Session memory (replaces Redis)
CREATE TABLE session_memory (
  session_id   VARCHAR(255) PRIMARY KEY,
  messages     JSONB DEFAULT '[]'::jsonb,
  updated_at   TIMESTAMP DEFAULT NOW()
);

-- Final trip storage
CREATE TABLE trip_plans (
  id                  VARCHAR(255) PRIMARY KEY,
  user_email          TEXT,
  session_id          TEXT,
  destination         TEXT,
  start_date          DATE,
  end_date            DATE,
  status              TEXT DEFAULT 'confirmed',
  itinerary           JSONB,
  confidence_score    INT,
  calendar_synced     BOOLEAN DEFAULT false,
  created_at          TIMESTAMP DEFAULT NOW()
);

-- V10 Background Tracking
-- Note: Error tracking, agent logs, weather checks and active trips utilize corresponding logging tables.
```

### 13.2 Credentials in n8n
| Credential Name | Type | Used In |
|---|---|---|
| `Google Gemini(PaLM) Api account` | googlePalmApi | Agent LLM, Moderation, STT, TTS |
| `Postgres account` | PostgreSQL | All DB nodes (session, trips, logs) |
| `Gmail account` | gmailOAuth2 | Gmail Send |
| `Google Calendar account` | googleCalendarOAuth2 | Calendar Sync |
