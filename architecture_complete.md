# OrchTravelAI — Complete Technical Architecture
### Node-Orchestrated Agentic Travel Planning System

**Version:** 3.4 — Final, Execution-Ready  
**Stack:** n8n · Gemini 2.0 · PostgreSQL · Redis · Google APIs  
**Features:** 30 (F1–F30)  
**Date:** May 2026

> ⚠️ **Before You Build:** Complete Section 0 (Pre-Build Checklist) first. Skipping it will cause OAuth2 errors, missing credentials, and database failures.

---

# TABLE OF CONTENTS

1. [System Overview](#1-system-overview)
2. [4-Layer Architecture](#2-4-layer-architecture)
3. [All 30 Features](#3-all-30-features)
4. [Technology Stack](#4-technology-stack)
5. [Supervisor Agent & Tools](#5-supervisor-agent--tools)
6. [Main Workflow — Node by Node](#6-main-workflow--node-by-node)
7. [Delivery Pipeline](#7-delivery-pipeline)
8. [Agent Tool Code](#8-agent-tool-code)
9. [Standalone Workflows](#9-standalone-workflows)
10. [Data Schema](#10-data-schema)
11. [Email Structure](#11-email-structure)
12. [Error Handling](#12-error-handling)
13. [API Credentials](#13-api-credentials)
14. [Database Schema](#14-database-schema)
15. [Deployment](#15-deployment)
16. [Phased Rollout](#16-phased-rollout)

---

# 0. PRE-BUILD CHECKLIST (Do This Before Opening n8n)

> Complete every item in this section before building a single node. These steps cannot be done inside n8n.

## 0.1 Infrastructure Setup

```bash
# 1. Install Docker Desktop (Windows/Mac) or Docker Engine (Linux)
#    https://docs.docker.com/get-docker/

# 2. Clone your project folder and add docker-compose.yml (Section 15)

# 3. Start all services
docker-compose up -d

# 4. Verify all containers running
docker-compose ps
# Expected: n8n (port 5678), postgres (port 5432), redis (port 6379) — all Up

# 5. Access n8n
open http://localhost:5678
# Create your admin account on first launch
```

## 0.2 Database Initialization

```bash
# Run all SQL from Section 14 to create tables
docker exec -it $(docker-compose ps -q postgres) psql -U n8n_user -d n8n

# Then paste and run all CREATE TABLE statements from Section 14
# Verify:
\dt
# Should show: trip_plans, conversations, agent_executions, error_logs, knowledge_base
\q
```

## 0.3 Google OAuth2 Setup (Required for Gmail + Google Calendar)

This is the most common failure point. Do it carefully.

```
1. Go to https://console.cloud.google.com
2. Create a new project: "OrchTravelAI"
3. Enable these APIs (APIs & Services → Enable APIs):
   - Gmail API
   - Google Calendar API
   - Google Maps Platform (all sub-APIs)
   - Cloud Text-to-Speech API
4. Create OAuth2 Credentials:
   APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID
   Application type: Web Application
   Authorized redirect URIs: http://localhost:5678/rest/oauth2-credential/callback
                              https://YOUR_DOMAIN/rest/oauth2-credential/callback
5. Download the client_id and client_secret
6. In n8n:
   Settings → Credentials → Add Credential → Google OAuth2
   Paste your client_id and client_secret
   Click "Sign in with Google" → Authorize both Gmail + Calendar scopes
```

## 0.4 Add All API Credentials in n8n

```
n8n → Settings → Credentials → New Credential for each:

┌─────────────────────────────┬──────────────────────────────────────┐
│ Credential Name             │ How to Create in n8n                 │
├─────────────────────────────┼──────────────────────────────────────┤
│ openAiApiKey                │ Header Auth: Authorization: Bearer sk-xxx │
│ googleGeminiApiKey          │ Header Auth: Authorization: Bearer AIza-xxx │
│ elevenLabsApiKey            │ Header Auth: xi-api-key: your-key    │
│ elevenLabsVoiceId           │ Generic Credential: value = voice_id │
│ googleMapsApiKey            │ Generic Credential: value = AIza-xxx │
│ googleCloudApiKey           │ Generic Credential: value = AIza-xxx │
│ gmailOAuth2                 │ Google OAuth2 (from step 0.3)        │
│ googleCalendarOAuth2        │ Google OAuth2 (same as gmail, reuse) │
│ openWeatherMapApiKey        │ Generic Credential: value = owm-key  │
│ serpApiKey                  │ Generic Credential: value = serp-key │
│ tavilyApiKey                │ Header Auth: Authorization: Bearer tvly-xxx │
│ exchangeRateApiKey          │ Generic Credential: value = era-key  │
│ api2pdfApiKey               │ Generic Credential: value = a2p-key  │
│ postgresqlConnection        │ PostgreSQL: host=localhost, db=n8n    │
│ redisConnection             │ Redis: host=localhost, port=6379      │
└─────────────────────────────┴──────────────────────────────────────┘
```

## 0.5 RAG Knowledge Base Seeding

The RAG tool (Tool 1) requires pre-loaded travel knowledge in PostgreSQL.

```javascript
// Run this as a one-time n8n Code node or Node.js script to seed initial knowledge
// Connect it to your PostgreSQL node with INSERT operation

const travelKnowledge = [
  { destination: 'bali', category: 'visa', content: 'Indonesia offers Visa on Arrival for 60+ countries at all international airports. Cost: USD 35. Extendable once for 30 days.' },
  { destination: 'bali', category: 'culture', content: 'Bali is predominantly Hindu. Dress modestly at temples. Sarongs required and available at entrance. Avoid pointing feet at sacred objects.' },
  { destination: 'bali', category: 'best_time', content: 'Best time to visit Bali: April-October (dry season). Avoid November-March (monsoon). Peak season July-August — book hotels 3 months in advance.' },
  { destination: 'paris', category: 'transport', content: 'Paris Metro: 16 lines, runs 5:30am-1:15am (2:15am weekends). Buy carnet of 10 tickets for savings. T+ ticket valid on Metro, RER, bus within Paris.' },
  { destination: 'paris', category: 'culture', content: 'French dining etiquette: Do not ask for takeaway at restaurants. Bread is served free. Tip 5-10% optional. Shops close Sunday. Bonjour before transactions is mandatory courtesy.' },
  { destination: 'dubai', category: 'laws', content: 'Dubai law: Public display of affection is illegal. Alcohol only at licensed venues. Ramadan: no eating/drinking in public daytime. Dress code: cover shoulders and knees in malls and public places.' },
  { destination: 'bangkok', category: 'scams', content: 'Bangkok common scams: Tuk-tuk gem shop tour (decline), Grand Palace closed today scam (false), taxi no meter (insist on meter or use Grab app). Always use metered taxis.' },
  { destination: 'general', category: 'packing', content: 'Universal packing tips: Carry copies of all documents. Pack adapters for local sockets. Travel insurance with medical evacuation. Download offline maps before departure. Emergency cash in local currency.' }
];

// For each item, generate an embedding and INSERT into knowledge_base table
// Use the OpenAI Embeddings API or Gemini embeddings
// This is a one-time setup step, not part of the live workflow
return [{ json: { seedCount: travelKnowledge.length, status: 'ready_to_embed' } }];
```

> **Quickstart:** For Phase 1, you can skip RAG seeding. The Supervisor Agent works without it — it just won't have pre-loaded destination knowledge. Add it in Phase 3.

## 0.6 n8n Environment Variables (add to docker-compose.yml environment section)

```yaml
# Add these to the n8n service environment in docker-compose.yml
- N8N_DEFAULT_BINARY_DATA_MODE=filesystem
- N8N_BINARY_DATA_STORAGE_PATH=/home/node/.n8n/binaryData
- EXECUTIONS_DATA_PRUNE=true
- EXECUTIONS_DATA_MAX_AGE=168        # keep 7 days of execution logs
- N8N_LOG_LEVEL=info
- N8N_PUSH_BACKEND=websocket          # for live execution status in UI
```

---

# 1. SYSTEM OVERVIEW

## 1.1 What OrchTravelAI Does

OrchTravelAI is a fully automated AI travel planning assistant built on **n8n** (a self-hosted workflow automation platform). A user types — or speaks — a natural language request like:

> *"Plan a 5-day trip to Bali for 2 people with a budget of ₹80,000. We like adventure and local food."*

The system then:

1. Validates and extracts intent from the message
2. Calls a **Supervisor AI Agent** (Gemini 2.0 Flash) with 9 specialist tools
3. Fetches real data: weather forecasts, hotel prices, exchange rates, cultural info, maps
4. Generates a complete structured day-by-day itinerary
5. Delivers it via:
   - **Email** — full HTML itinerary + PDF attachment + MP3 audio briefing
   - **Google Calendar** — all activities synced as events with reminders
   - **Chat response** — JSON itinerary returned to the frontend in real time
6. Monitors active trips **every 6 hours** (cron) and auto-replans if heavy rain is forecast on outdoor activity days
7. Watches flight prices in the background and emails an alert when the target price is hit

## 1.2 Core Design Principles

| Principle | Implementation |
|---|---|
| **Supervisor Pattern** | One Gemini agent orchestrates 9 specialist tools |
| **Separation of Concerns** | Each feature is a distinct n8n node or sub-workflow |
| **Graceful Degradation** | Every external API call has `continueOnFail: true` + fallback |
| **Stateful Conversations** | Redis stores last 20 turns; PostgreSQL stores full history |
| **Fail-Safe LLM Chain** | Gemini → GPT-4o → Claude 3.5 → GPT-3.5 |
| **Observability** | All agent executions logged to PostgreSQL |

---

# 2. 4-LAYER ARCHITECTURE

```
╔══════════════════════════════════════════════════════════════════════╗
║                    LAYER 1 — INTERFACE                               ║
║                                                                      ║
║  Web Chat UI ──┐                  ┌── Google Cloud TTS (Neural2-J)  ║
║  Mobile App ───┼──► n8n Webhook   ├── ElevenLabs (fallback TTS)     ║
║  Voice Mic ────┘                  └── OpenAI Whisper (STT)          ║
╚══════════════════════════════════════════════════════════════════════╝
                              │
╔══════════════════════════════════════════════════════════════════════╗
║                   LAYER 2 — ORCHESTRATION                            ║
║                                                                      ║
║  Input Normalization → Content Moderation → Entity Extraction        ║
║  → Budget Gate → Memory Retrieval → Workflow Engine                  ║
║  → Delivery Pipeline (TTS → PDF → Email → Calendar → Response)      ║
║                                                                      ║
║  Standalone Scheduled Workflows:                                     ║
║    [F20] Cron Replanning (every 6h)                                  ║
║    [F22] Calendar Sync (on user approval)                            ║
║    [F23] Price Watch (24h Wait Node loop)                            ║
╚══════════════════════════════════════════════════════════════════════╝
                              │
╔══════════════════════════════════════════════════════════════════════╗
║                    LAYER 3 — AGENT                                   ║
║                                                                      ║
║  ┌─────────────────────────────────────────────────────────────┐    ║
║  │          SUPERVISOR AGENT (Gemini 2.0 Flash)                │    ║
║  │                   9 Specialist Tools                         │    ║
║  └──────────────────────────┬──────────────────────────────────┘    ║
║    ┌─────┬───────┬──────┬──────────┬──────┬──────┬──────┬────┬────┐  ║
║    │ RAG │Weather│Budget│  Maps    │Hotels│Safety│Reddit│Wiki│ FX │  ║
║    │Tool │ Tool  │ Tool │Routes Tool│ Tool │ Tool │ Tool │Tool│Tool│  ║
║    └─────┴───────┴──────┴──────────┴──────┴──────┴──────┴────┴────┘  ║
║                    (9 tools total — see Section 5.3)                  ║
╚══════════════════════════════════════════════════════════════════════╝
                              │
╔══════════════════════════════════════════════════════════════════════╗
║                  LAYER 4 — DATA & EXTERNAL APIs                      ║
║                                                                      ║
║  PostgreSQL+pgvector  Redis 7  OpenWeatherMap  Google Maps           ║
║  SerpApi  Gmail API  Google Calendar  Tavily  Wikipedia              ║
║  ExchangeRate-API  Api2Pdf  Google Cloud TTS  ElevenLabs             ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

# 3. ALL 30 FEATURES

| ID | Feature Name | Description | Layer | Status |
|---|---|---|---|---|
| **F1** | Multi-Agent Architecture | Supervisor + specialist tools via n8n | 2, 3 | Core |
| **F2** | Voice-Based Travel Assistant | STT (Whisper) + TTS (Google Neural2) | 1 | Core |
| **F3** | Budget-First Planning | Strict budget allocation + feasibility check | 3 | Core |
| **F4** | Activity-Based Personalization | Interest-driven scheduling from user prefs | 3 | Core |
| **F5** | RAG-Enhanced Recommendations | PGVector for destination knowledge retrieval | 3, 4 | Core |
| **F6** | Google Maps Route Visualization | Day-wise routes + clickable map links | 3, 4 | Core |
| **F7** | Automated Email Delivery | Full HTML itinerary via Gmail | 3, 4 | Core |
| **F8** | Google Calendar Integration | Events per activity with reminders | 3, 4 | Core |
| **F9** | Conversational Memory | Redis (last 20 turns) + PostgreSQL (full) | 2 | Core |
| **F10** | Dynamic Replanning | Quality judge loop — re-runs if score < 7 | 3 | Core |
| **F11** | Multi-City Support | Multiple destinations in one itinerary | 3 | Core |
| **F12** | Hotel Recommendations | Budget-aware hotel ranking via Google Places | 3 | Core |
| **F13** | Nearby Suggestions | Restaurants, ATMs, pharmacies via Places | 3, 4 | Core |
| **F14** | Travel Safety Advisories | Safety score + emergency contacts | 3 | Core |
| **F15** | Group Travel Support | Per-person cost split + group activities | 2, 3 | Core |
| **F16** | Offline Export | PDF itinerary attached to email | 2 | Core |
| **F17** | Smart Reminders | Calendar reminders (30 min popup + email) | 3 | Core |
| **F18** | Scalable n8n Backend | Queue mode, Redis Bull MQ, Docker | 2, 4 | Core |
| **F19** | Quick Trip Mode | Instant 1–3 day plan with minimal input | 2, 3 | Core |
| **F20** | Auto Replanning (Cron) | Weather-triggered cron replanning every 6h | Scheduled | Advanced |
| **F21** | Group Expense Splitter | "Who Owes Whom" settlement table | 3 | Advanced |
| **F22** | One-Click Calendar Sync | Full calendar sync on approval button click | Scheduled | Advanced |
| **F23** | Flight Price Watch | Background 24h price watcher + email alert | Scheduled | Advanced |
| **F24** | Reddit Sentiment Engine | Tavily search for hidden gems vs overrated | 3 | Advanced |
| **F25** | Rush-Hour Transit Buffer | Time-specific Distance Matrix + buffer insert | 3 | Advanced |
| **F26** | PDF Itinerary Export | Api2Pdf HTML→PDF + Gmail binary attach | 2 | Advanced |
| **F27** | Wikipedia Cultural Guide | Landmark history + etiquette per activity | 3 | Advanced |
| **F28** | Purchasing Power Index | Daily cost basket in local currency | 3 | Advanced |
| **F29** | Last-Mile Transit | Google Maps transit mode for airport→hotel | 3 | Advanced |
| **F30** | Audio Day Briefing (TTS) | 45-sec MP3 Day 1 summary via Google TTS | 1 | Advanced |

---

# 4. TECHNOLOGY STACK

| Component | Technology | Version / Model | Notes |
|---|---|---|---|
| **Workflow Engine** | n8n self-hosted | Latest | Queue mode + Docker |
| **Primary LLM** | Google Gemini | gemini-2.0-flash | Supervisor Agent |
| **Fallback LLM 1** | OpenAI | GPT-4o | Auto failover |
| **Fallback LLM 2** | Anthropic | Claude 3.5 Sonnet | Second fallback |
| **Fallback LLM 3** | OpenAI | GPT-3.5-turbo | Last resort |
| **Speech-to-Text** | OpenAI Whisper | whisper-1 | Voice input |
| **TTS Primary** | Google Cloud TTS | en-US-Neural2-J | Day 1 MP3 briefing |
| **TTS Fallback** | ElevenLabs | eleven_multilingual_v2 | Auto fallback |
| **Relational DB** | PostgreSQL | 16 | Trips, logs, history |
| **Vector DB** | pgvector extension | — | RAG knowledge base |
| **Cache / Queue** | Redis | 7 | Session memory, Bull MQ |
| **Maps** | Google Maps Platform | — | Directions, Places, Matrix |
| **Weather** | OpenWeatherMap | — | 5-day 3-hour forecast |
| **Flights / Hotels** | SerpApi | — | Google Flights/Hotels engine |
| **Email** | Gmail API | — | OAuth2 via n8n |
| **Calendar** | Google Calendar API | — | OAuth2 via n8n |
| **Reddit Search** | Tavily Search | — | Filtered to reddit.com |
| **Cultural Data** | Wikipedia REST API | — | No auth required |
| **Currency** | ExchangeRate-API | v6 | 1,500 req/month free |
| **PDF** | Api2Pdf | v2 | 100 PDFs/month free |
| **Containerization** | Docker + Compose | — | Multi-service stack |

---

# 5. SUPERVISOR AGENT & TOOLS

## 5.1 Supervisor Agent Configuration

```yaml
n8n Node Type:  @n8n/n8n-nodes-langchain.agent
LLM:            lmChatGoogleGemini
Model:          gemini-2.0-flash
Temperature:    0.3
Max Tokens:     8192
Max Iterations: 25
Memory:
  Type:         Window Buffer Memory
  Window Size:  20 messages
  Session Key:  {{ $json.sessionId }}
```

## 5.2 Supervisor System Prompt

```
You are OrchTravelAI — a supervisor AI agent for a travel planning system.
You coordinate 12 specialist tools to build accurate, personalized itineraries.

MANDATORY EXECUTION ORDER (call tools in this sequence):
1.  ExchangeRate Currency Tool    — get rate before all cost calculations
2.  Weather Forecast Tool         — forecast for destination + travel dates
3.  Budget Calculator Tool        — allocate budget using rate from step 1
4.  Flight Search Tool            — find REAL flights for the trip dates (outbound + return)
5.  Hotel Search Tool             — find REAL hotels with prices and booking links
6.  Google Maps Routes Tool       — calculate travel time between each activity
7.  Safety Check Tool             — get safety score + emergency contacts
8.  Wikipedia Cultural Guide Tool — call for EACH major attraction (underscores in name)
9.  Reddit Sentiment Tool         — ONLY if user asks for hidden gems / local tips
10. RAG Knowledge Base Tool       — destination-specific travel knowledge
11. Nearby Suggestions Tool       — restaurants, ATMs, pharmacies near each hotel

STRICT RULES:
- NEVER invent hotel prices, flight times, airlines, or prices — always use tool data
- Use ONLY flight data returned by the Flight Search Tool
- Use ONLY hotel data (name, price, address, bookingUrl) returned by the Hotel Search Tool
- If targetFlightPrice is provided (not null), activate price monitoring — note it in the output JSON as "priceWatchTarget"
- If any tool fails, note that section as "data unavailable" and continue
- Always return a COMPLETE itinerary JSON — never partial
- For groups (groupSize > 1), include expense_split placeholder in output
- For airport arrivals on Day 1, call Maps tool with mode=transit for last-mile
- For each activity, call Maps tool with departure_time for rush-hour detection

You receive the following context from the workflow:
- message: user's travel request
- extractedEntities: { budget, days, groupSize, travelStyle }
- targetFlightPrice: user's target flight price (null if not set) — pass through to output JSON

OUTPUT FORMAT:
Return ONLY a valid JSON object matching the itinerary schema (see SCHEMA below).
Do not include any explanation text outside the JSON.

SCHEMA (required top-level fields):
{
  "destination": ["City, Country"],   // array — supports multi-city
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "groupSize": 2,
  "travelStyle": "adventure",
  "currency": "INR",
  "totalBudget": 80000,
  "confidenceScore": 85,
  "priceWatchTarget": null,           // number or null — from targetFlightPrice input
  "flights": [
    {
      "type": "outbound",             // or "return"
      "airline": "IndiGo",
      "flightNumber": "6E-204",
      "from": "DEL",
      "to": "DPS",
      "departureTime": "2024-06-01T06:30:00",
      "arrivalTime": "2024-06-01T14:45:00",
      "price": 12500,
      "currency": "INR",
      "bookingUrl": "https://...",
      "dataSource": "SerpApi"
    }
  ],
  "budgetSummary": { "breakdown": {}, "alert": null },
  "days": [
    {
      "dayNumber": 1,
      "date": "YYYY-MM-DD",
      "theme": "Arrival & Exploration",
      "weather": { "condition": "", "tempC": 28, "rain": false },
      "hotel": {
        "name": "Hotel Name from SerpApi",
        "address": "Full address",
        "rating": 4.2,
        "pricePerNight": 2500,
        "currency": "INR",
        "bookingUrl": "https://...",
        "dataSource": "SerpApi"
      },
      "activities": [
        {
          "name": "", "startTime": "ISO", "endTime": "ISO",
          "address": "", "googleMapsLink": "", "cost": 0,
          "localGuide": { "summary": "", "culturalTip": "" },
          "transitToNext": { "needsBuffer": false, "travelMinutes": 15, "transitBuffer": { "note": "" } }
        }
      ],
      "meals": [{ "type": "lunch", "restaurant": "", "estimatedCost": 0 }],
      "dailyCost": 0,
      "lastMileTransit": null
    }
  ],
  "safetyInfo": { "score": 8, "advisories": [] },
  "localInsights": { "hiddenGems": [], "overrated": [] },
  "purchasingPower": {},
  "splittingLogic": null
}
```

## 5.3 All 12 Supervisor Tools

### Tool 1 — RAG Knowledge Base
```yaml
Type:   toolVectorStore  
Store:  PGVector (PostgreSQL + pgvector)
Purpose: Retrieve destination-specific travel tips, seasonal advice,
         visa info, local customs from pre-ingested knowledge base
```

### Tool 2 — Weather Forecast
```yaml
Type:   toolHttpRequest
URL:    https://api.openweathermap.org/data/2.5/forecast
Params:
  q:      {{ $fromAI('city', 'Destination city name') }}
  cnt:    40
  units:  metric
  appid:  {{ $credentials.openWeatherMapApiKey }}
Purpose: 5-day 3-hour forecast — rain probability, temperature, conditions
```

### Tool 3 — Budget Calculator (toolCode)
*(Full code in Section 8.1)*

### Tool 4 — Google Maps Routes
```yaml
Type:   toolHttpRequest
URL:    https://maps.googleapis.com/maps/api/distancematrix/json
Params:
  origins:        {{ $fromAI('origin', 'Starting location') }}
  destinations:   {{ $fromAI('destination', 'Ending location') }}
  departure_time: {{ $fromAI('departureUnixTime', 'Unix timestamp of departure') }}
  traffic_model:  best_guess
  key:            {{ $credentials.googleMapsApiKey }}
Purpose: Travel time with live traffic — needed for rush-hour buffer detection
```

### Tool 4b — Flight Search (SerpApi)

> FIX (D1): This tool was missing entirely. SerpApi was listed in the tech stack and credentials
> but never implemented. Without this, all flight data is hallucinated by the LLM.

```yaml
Type:   toolHttpRequest
URL:    https://serpapi.com/search
Method: GET
Params:
  engine:           google_flights
  departure_id:     {{ $fromAI('originAirport', 'IATA code of origin airport e.g. DEL, BOM') }}
  arrival_id:       {{ $fromAI('destAirport', 'IATA code of destination airport e.g. DPS, CDG') }}
  outbound_date:    {{ $fromAI('outboundDate', 'Departure date YYYY-MM-DD') }}
  return_date:      {{ $fromAI('returnDate', 'Return date YYYY-MM-DD or empty for one-way') }}
  currency:         {{ $fromAI('currency', 'Currency code e.g. INR, USD') }}
  hl:               en
  api_key:          {{ $credentials.serpApiKey }}
Tool Description: "Search real flights via Google Flights. Input: { originAirport: 'DEL', destAirport: 'DPS', outboundDate: '2024-06-01', returnDate: '2024-06-06', currency: 'INR' }"
continueOnFail: true
Purpose: F23 — Real flight prices, airlines, booking links. Call ONCE for outbound + return.
Returns: best_flights[].{ flights[].{ airline, flight_number, departure_airport, arrival_airport,
          departure_time, arrival_time }, price, booking_token }
```

### Tool 5 — Hotel Search (SerpApi Google Hotels)

> FIX (D2): The original Tool 5 used Google Places nearbysearch which returns only proximity
> and price_level (0-4) — NO actual room prices or booking links. Replaced with SerpApi
> Google Hotels which returns real nightly rates and direct booking URLs.

```yaml
Type:   toolHttpRequest
URL:    https://serpapi.com/search
Method: GET
Params:
  engine:     google_hotels
  q:          {{ $fromAI('hotelQuery', 'Hotel search query e.g. Hotels in Ubud Bali') }}
  check_in_date:  {{ $fromAI('checkIn', 'Check-in date YYYY-MM-DD') }}
  check_out_date: {{ $fromAI('checkOut', 'Check-out date YYYY-MM-DD') }}
  adults:     {{ $fromAI('adults', 'Number of adult guests') }}
  currency:   {{ $fromAI('currency', 'Currency code e.g. INR, USD') }}
  max_price:  {{ $fromAI('maxPricePerNight', 'Max price per night in destination currency') }}
  rating:     {{ $fromAI('minRating', '6=2star 7=3star 8=4star 9=5star') }}
  hl:         en
  api_key:    {{ $credentials.serpApiKey }}
Tool Description: "Search real hotels with prices and booking links via Google Hotels. Input: { hotelQuery: 'Hotels in Ubud Bali', checkIn: '2024-06-01', checkOut: '2024-06-06', adults: 2, currency: 'INR', maxPricePerNight: 4000, minRating: 7 }"
continueOnFail: true
Purpose: F12 — Real hotel prices per night + booking links. Pick the best 1 per destination.
Returns: properties[].{ name, description, overall_rating, prices[].{ rate_per_night.lowest },
          link, gps_coordinates, nearby_places }
```

### Tool 6 — Safety Check (toolCode)
```yaml
Tool Description: "Check travel safety advisories for a destination city. Input: { destination: 'city name' }"
```
```javascript
// Safety Check Tool — receives { destination } from Supervisor Agent via toolCode interface
const data = $input.first().json;
const destination = data.destination || '';

// Static safety database (extend with real API like Travel Advisory API)
const safetyDb = {
  'bali':       { score: 8, advisories: ['Visa on arrival', 'Dengue prevention', 'Traffic — use GrabBike'] },
  'paris':      { score: 8, advisories: ['Pickpocket hotspots near Eiffel Tower', 'Emergency: 112'] },
  'bangkok':    { score: 7, advisories: ['Scam awareness in tourist areas', 'Heat advisory May-Jun'] },
  'dubai':      { score: 9, advisories: ['Strict dress code in malls/mosques', 'Alcohol regulations'] },
  'new delhi':  { score: 6, advisories: ['Air quality index', 'Book reliable transport', 'Keep passport copy'] },
  'default':    { score: 7, advisories: ['Check your government travel advisory before departure', 'Purchase travel insurance', 'Share itinerary with family'] }
};

const key = destination.toLowerCase().split(',')[0].trim();
const info = safetyDb[key] || safetyDb['default'];

return [{ json: {
  destination,
  safetyScore: info.score,
  advisories: info.advisories,
  emergencyContacts: {
    international: '112 (works globally)',
    police: 'Check local listings',
    ambulance: 'Check local listings'
  },
  travelInsuranceRecommended: info.score < 8
}}];
```

### Tool 7 — Reddit Sentiment Search (Tavily)
```yaml
Type:   toolHttpRequest
URL:    https://api.tavily.com/search
Method: POST
Body:
  api_key:        {{ $credentials.tavilyApiKey }}
  query:          {{ $fromAI('searchQuery', 'Reddit search query e.g. hidden gems Bali reddit') }}
  search_depth:   advanced
  include_domains: ["reddit.com"]
  max_results:    5
Purpose: Find authentic Reddit travel tips — hidden gems, what to avoid
Note:   Supervisor must call this TWICE — once for hidden gems, once for overrated
```

### Tool 8 — Wikipedia Cultural Guide
```yaml
Type:   toolHttpRequest
URL:    https://en.wikipedia.org/api/rest_v1/page/summary/{{ $fromAI('landmarkWithUnderscores', 'Landmark name using underscores not spaces — e.g. Eiffel_Tower') }}
Method: GET
Headers:
  User-Agent: OrchTravelAI/3.0 (contact@example.com)
  Accept:     application/json
continueOnFail: true
Purpose: Get landmark history (350 chars) + detect cultural etiquette rules
IMPORTANT: Location name MUST use underscores — 'Angkor_Wat' not 'Angkor Wat'
```

### Tool 9 — ExchangeRate Currency
```yaml
Type:   toolHttpRequest
URL:    https://v6.exchangerate-api.com/v6/{{ $credentials.exchangeRateApiKey }}/pair/{{ $fromAI('baseCurrency','Home currency ISO e.g. USD') }}/{{ $fromAI('targetCurrency','Destination currency ISO e.g. IDR') }}
Method: GET
continueOnFail: true
Purpose: Get live exchange rate — MUST be called before Budget Calculator
Returns: { result: "success", conversion_rate: 15500.0, base_code: "USD", target_code: "IDR" }
```

### Tool 10 — Nearby Suggestions (F13)

> ⚠️ **FIX (MN1):** F13 (Nearby Suggestions) was listed as Core but had no tool implementation.
> This tool reuses the Google Places API with different `type` values.

```yaml
Type:   toolHttpRequest
URL:    https://maps.googleapis.com/maps/api/place/nearbysearch/json
Params:
  location:  {{ $fromAI('latLng', 'Lat,lng of the hotel or activity location') }}
  radius:    1000
  type:      {{ $fromAI('placeType', 'One of: restaurant, pharmacy, atm, hospital, convenience_store') }}
  key:       {{ $credentials.googleMapsApiKey }}
Tool Description: "Find nearby places (restaurants, ATMs, pharmacies, hospitals) around a location.
  Input: { latLng: '28.6139,77.2090', placeType: 'restaurant' }"
continueOnFail: true
Purpose: F13 — Find nearby amenities for each day's hotel or activity location
```

> **Note (MN2 — F11 Multi-City):** The Supervisor Agent handles multi-city trips by calling
> the weather, hotel, maps, and nearby tools once per destination. No special parsing node
> is needed — the agent's system prompt (Section 5.2) instructs it to iterate over each
> destination sequentially. The `itinerary.destination` array already supports multiple
> entries (normalized in Node 12).

---

# 6. MAIN WORKFLOW — NODE BY NODE

## 6.1 Complete Node Flow

```
Node 1:  Chat Trigger  ──────────────────────────────────┐
Node 2:  Webhook ──► Node 2b: Rate Limiter ─────────────►├──► Node 3: Normalize Input
                                                         │
Node 3:  Normalize Input ──────────────────────────────────► Node 4: Voice IF
Node 4:  Voice IF
  ├── TRUE  ──► Node 5a: Decode Base64 ──► Node 5b: Whisper STT ──┐
  └── FALSE ──────────────────────────────────────────────────────►├──► Node 6: Sentiment
  (Both paths converge directly at Node 6 — no Merge node needed;
   n8n IF-branch outputs can connect to the same downstream node)
Node 6:  Sentiment Analysis ───────────────────────────────────────► Node 7: Moderation HTTP
Node 7:  Content Moderation (HTTP Request) ────────────────────────► Node 7b: Restore Context
Node 7b: Restore Context (Code — merges moderation result with
         original workflow data from Node 6) ──────────────────────► Node 8: Moderate IF
Node 8:  Moderate IF
  ├── FLAGGED ──► Blocked Set Node ────────────────────────────────► Node 21b: Source Switch
  └── CLEAN  ──────────────────────────────────────────────────────► Node 8b: Entity Extract
Node 8b: Entity Extraction ────────────────────────────────────────► Node 9: Budget IF
Node 9:  Budget IF
  ├── NO BUDGET ──► Node 9b: Ask Budget ───────────────────────────► Node 21b: Source Switch
  └── HAS BUDGET ──────────────────────────────────────────────────► Node 10: Memory
Node 10: Redis GET ──► Code (parse memory) ────────────────────────► Node 11: Supervisor
Node 11: Supervisor Agent (Gemini 2.0 + 10 Tools) ────────────────► Node 11w: LLM Failover
Node 11w: LLM Failover Wrapper (Code — passes through on success,
          tries GPT-4o → Claude 3.5 → GPT-3.5 on failure) ────────► Node 12: Format
Node 12: Format Response + HTML Builder ───────────────────────────► Node 13: Quality Judge
Node 13: Quality Judge (Gemini HTTP) ──► Node 13b: Restore Context
         (Code — merges judge result with original data from
          Node 12 using $('Node 12').first().json) ────────────────► Node 14: Quality IF
Node 14: Quality IF (OR mode — pass if score ≥ 7 OR retries ≥ 2)
  ├── FAIL (score < 7 AND retries < 2) ──► Replan Set ─────────────► Node 11: Supervisor
  └── PASS ────────────────────────────────────────────────────────► DELIVERY PIPELINE

═══════════════════ DELIVERY PIPELINE ═══════════════════
Node 15:  Day 1 Briefing Script (Code)
Node 16:  Google Cloud TTS (HTTP Request)
Node 16b: TTS Success IF
  ├── SUCCESS ──► Node 16c: Decode MP3 Binary ──┐
  └── FAIL    ──► Node 16d: ElevenLabs Fallback ►├──► Node 16e: Merge TTS
Node 16e: Merge TTS (chooseBranch mode — forwards whichever TTS branch fires)
Node 17:  Api2Pdf Request (HTTP Request — uses $('Node 12') for itineraryHtml)
Node 17b: PDF IF (FileUrl exists?)
  ├── YES ──► Node 17c: Download PDF Binary ──┐
  └── NO  ──► Skip (no PDF attachment) ───────►├──► Node 17d: Merge PDF
Node 17d: Merge PDF (chooseBranch mode — forwards whichever PDF branch fires)
Node 18:  Gmail Send (uses $('Node 12') for HTML + $('Node 16e') for audio)
Node 19:  Calendar Agent (Execute Sub-Workflow, non-blocking)
Node 20:  Memory Update (Code — prepares Redis + PG data)
Node 22:  Redis SET (session memory, TTL 24h)
Node 23:  PostgreSQL INSERT trip_plans
Node 23b: PostgreSQL INSERT conversations (user + assistant turns)
Node 23c: Agent Execution Logger (Code + PostgreSQL INSERT agent_executions)
Node 21b: Source Switch (Switch Node)
  ├── 'chat'    ──► END (chatTrigger responds automatically)
  └── 'webhook' ──► Node 21: Respond to Webhook
```

---

## 6.2 Node Specifications (Complete)

### Node 1 — Chat Trigger
```yaml
Type:   @n8n/n8n-nodes-langchain.chatTrigger
Config: allowedOrigins: "https://YOUR_DOMAIN"   # ← replace with your actual domain; use "*" ONLY in local dev
Output: { chatInput: string, sessionId: string }
→ Connect to: Node 3
```

### Node 2 — Webhook
```yaml
Type:           n8n-nodes-base.webhook
Path:           /travel-assistant
Method:         POST
Response Mode:  responseNode   ← REQUIRED (needed for Respond to Webhook node)
Authentication: headerAuth     ← RECOMMENDED: add API key auth to prevent abuse
Expected Body:
  {
    "message":           "Plan a 5-day trip to Bali for 2, budget ₹80000",
    "sessionId":         "user-abc-123",
    "email":             "user@example.com",
    "audioBase64":       null,
    "targetFlightPrice": null
  }
→ Connect to: Node 2b
```

### Node 2b — Rate Limiter (Code Node)

> ⚠️ **Without rate limiting, an attacker can exhaust all API credits by spamming the webhook.**

```javascript
// FIX (G1): Rate limiter — prepares key for downstream Redis check
const data = $input.first().json;
const sessionId = data.sessionId || 'anonymous';
const rateLimitKey = `ratelimit:${sessionId}`;
const now = Date.now();
return [{ json: { ...data, _rateLimitKey: rateLimitKey, _rateLimitTs: now } }];
```
→ Connect to: Node 2b-i (Redis GET)

### Node 2b-i — Rate Limit Redis GET (Redis Node)
```yaml
Type:          n8n-nodes-base.redis
Operation:     get
Credential:    redisConnection
Key:           {{ $json._rateLimitKey }}
continueOnFail: true
→ Connect to: Node 2b-ii (Rate Limit IF)
```

### Node 2b-ii — Rate Limit IF (IF Node)
```yaml
Type: n8n-nodes-base.if
Condition:
  Left:      {{ Number($json.value || 0) }}
  Operation: largerThan
  Right:     10
TRUE  → Node 2b-Blocked (return 429)
FALSE → Node 2b-iii (Redis INCR — allow request)
```

### Node 2b-Blocked — Rate Limit Response (Code Node)
```javascript
// Return 429 Too Many Requests via Respond to Webhook
return [{ json: {
  status: 429,
  error: 'Rate limit exceeded. Max 10 requests per minute per session.',
  sourceTrigger: $input.first().json.sourceTrigger || 'webhook'
}}];
// → Connect to: Node 21b (Source Switch routes to Respond to Webhook with 429)
```

### Node 2b-iii — Rate Limit Redis INCR (HTTP Request or Code Node)
```javascript
// Increment + set 60s TTL using Redis node chain
// In n8n, use two Redis nodes:
//   1. Redis INCR: Operation=incr, Key={{ $json._rateLimitKey }}
//   2. Redis EXPIRE: Operation=expire, Key={{ $json._rateLimitKey }}, TTL=60
// For simplicity, both can be combined via a Code node:
const data = $input.first().json;
// Note: actual INCR/EXPIRE done via the two Redis nodes below
return [{ json: { ...data } }];
```
→ Connect to: Node 3

### Node 3 — Normalize Input (Code Node)
```javascript
// Unifies Chat Trigger + Webhook inputs into one consistent shape
const data = $input.first().json;

return [{
  json: {
    message:           data.chatInput          || data.message        || '',
    sessionId:         data.sessionId                                 || `session_${Date.now()}`,
    email:             data.email                                     || null,
    audioBase64:       data.audioBase64                               || null,
    targetFlightPrice: data.targetFlightPrice                         || null,
    sourceTrigger:     data.chatInput ? 'chat' : 'webhook'
  }
}];
```
→ Connect to: Node 4

### Node 4 — Voice Detection IF
```yaml
Type: n8n-nodes-base.if
Condition:
  Left:      {{ $json.audioBase64 }}
  Operation: isNotEmpty
TRUE  → Node 5a
FALSE → Node 6 (skip STT)
```

### Node 5a — Decode Audio Base64 (Code Node)
```javascript
// Converts base64 audio string to binary for Whisper API
const data = $input.first().json;

const base64String = data.audioBase64 || '';
// Strip data URL prefix if present: "data:audio/webm;base64,..."
const cleanBase64 = base64String.includes(',')
  ? base64String.split(',')[1]
  : base64String;

const buffer = Buffer.from(cleanBase64, 'base64');

const binaryData = await this.helpers.prepareBinaryData(
  buffer,
  'recording.webm',
  'audio/webm'
);

return [{
  json: { ...data },
  binary: { audio: binaryData }
}];
```
→ Connect to: Node 5b

### Node 5b — Whisper STT (HTTP Request)
```yaml
Type:    n8n-nodes-base.httpRequest
URL:     https://api.openai.com/v1/audio/transcriptions
Method:  POST
Headers:
  Authorization: Bearer {{ $credentials.openAiApiKey }}
Body:    multipart-form-data
  file:            {{ $binary.audio }}   (parameterType: formBinaryData)
  model:           whisper-1
  response_format: json
continueOnFail: true
Timeout: 30000
→ Connect to: Node 6
```

### Node 6 — Sentiment Analysis (Code Node)
*(Runs on both voice path — after STT — and text path — direct from Node 4)*
```javascript
// Detect user sentiment + normalize 'message' field
const data = $input.first().json;

// After Whisper STT, transcription is in data.text
// On text path, it's already in data.message
const text = data.text || data.message || '';

const frustrated = ['frustrated','annoyed','angry','useless','broken','terrible','hate','awful'];
const positive   = ['great','love','perfect','awesome','excellent','wonderful','thank'];

const textLow = text.toLowerCase();
const fScore  = frustrated.filter(w => textLow.includes(w)).length;
const pScore  = positive.filter(w => textLow.includes(w)).length;

const sentiment =
  fScore >= 2 ? 'frustrated' :
  fScore === 1 ? 'slightly_negative' :
  pScore >= 1 ? 'positive' : 'neutral';

return [{
  json: {
    ...data,
    message:        text,        // normalize — always 'message' going forward
    sentiment,
    frustrationScore: fScore,
    requiresEmpathy:  fScore >= 2
  }
}];
```
→ Connect to: Node 7

> **Note (Node 6b removed):** The original architecture included a `passThrough` Merge node here,
> but since both the voice path (5b → 6) and text path (4 FALSE → 6) already converge at Node 6,
> a Merge node with only one input is unnecessary and may error. Node 6 connects directly to Node 7.

### Node 7 — Content Moderation (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://api.openai.com/v1/moderations
Method: POST
Headers:
  Authorization: Bearer {{ $credentials.openAiApiKey }}
  Content-Type:  application/json
Body:   { "input": "{{ $json.message }}" }
continueOnFail: true   ← if moderation API is down, treat as clean
Timeout: 10000
→ Connect to: Node 7b
```

### Node 7b — Restore Context After Moderation (Code Node)

> ⚠️ **Critical fix:** The Moderation HTTP Request replaces `$json` with the API response
> (`{ results: [...] }`), losing `message`, `sessionId`, `email`, and all other fields.
> This Code node merges the moderation result back with the original workflow data.

```javascript
// Merge moderation API result with original data from Node 6
const moderationResult = $input.first().json;
const originalData     = $('Node 6').first().json;   // ← n8n expression to reference earlier node output

return [{
  json: {
    ...originalData,
    moderationResult: moderationResult.results || [],
    flagged: moderationResult.results?.[0]?.flagged || false
  }
}];
```
→ Connect to: Node 8

### Node 8 — Moderation IF
```yaml
Type: n8n-nodes-base.if
Condition:
  Left:      {{ $json.flagged }}   ← uses pre-extracted field from Node 7b
  Operation: equal
  Right:     true

TRUE  → Node 8-Blocked (separate Code node — see below)
FALSE → Node 8b
```

### Node 8-Blocked — Blocked Response (Code Node)

> FIX (G2): The blocked response must be a **separate named node** on the canvas —
> not inline code inside the IF node YAML.

```javascript
// Separate Code node connected to Node 8 TRUE output
const data = $input.first().json;
return [{ json: {
  status:        'blocked',
  response:      'I can only help with travel planning. Please rephrase your request.',
  sourceTrigger: $('Node 3').first().json.sourceTrigger   // preserve for Node 21b routing
}}];
```
→ Connect to: Node 21b (Source Switch)

### Node 8b — Entity Pre-Extraction (Code Node)
```javascript
// Extract structured data from natural language message
const data = $input.first().json;
const text = data.message || '';

// ── Budget ───────────────────────────────────────────────────────────────
// Matches: $2000, ₹80,000, Rs. 50000, 80000 INR, €1500, 80k
// FIX (Error 6): Changed (\d[\d,]*) to require currency symbol or suffix
//   — prevents matching empty strings on non-budget messages
// FIX (Error 7): Handle 'k' suffix directly in post-match logic
const budgetRaw = text.match(
  /(?:[\$₹€£]|Rs\.?\s*|INR\s*|USD\s*|EUR\s*|GBP\s*)(\d[\d,]+)(?:\s*k\b)?|\b(\d[\d,]+)\s*(?:k\b|INR|USD|EUR|GBP|₹|\$)/i
);
let budget = null;
if (budgetRaw) {
  const rawDigits = (budgetRaw[1] || budgetRaw[2] || '').replace(/,/g, '');
  budget = parseInt(rawDigits, 10) || null;
  // Handle "80k" — check if 'k' immediately follows the matched number
  if (budget && /\dk\b/i.test(text.slice(budgetRaw.index, budgetRaw.index + budgetRaw[0].length + 2))) {
    budget *= 1000;
  }
}

// ── Days / Nights ────────────────────────────────────────────────────────
const daysRaw = text.match(/(\d+)\s*(day|night|week)/i);
let days = null;
if (daysRaw) {
  days = daysRaw[2].toLowerCase() === 'week'
    ? parseInt(daysRaw[1]) * 7
    : parseInt(daysRaw[1]);
}

// ── Group Size ───────────────────────────────────────────────────────────
const groupRaw = text.match(/(\d+)\s*(people|person|pax|of us|adults?|friends?|travell?ers?)/i);
const groupSize = groupRaw ? parseInt(groupRaw[1]) : 1;

// ── Travel Style ─────────────────────────────────────────────────────────
const styles = {
  luxury:     /luxury|5.star|premium|high.end|lavish/i,
  budget:     /budget|cheap|backpack|hostel|low.cost|economical/i,
  adventure:  /adventure|trek|hike|camping|outdoor|extreme|sport/i,
  cultural:   /culture|history|heritage|museum|temple|art/i,
  family:     /family|kids?|children|toddler|child/i,
  romantic:   /romantic|honeymoon|couple|anniversary/i
};
let travelStyle = 'standard';
for (const [style, pat] of Object.entries(styles)) {
  if (pat.test(text)) { travelStyle = style; break; }
}

// ── Feature Intent Flags ─────────────────────────────────────────────────
const priceWatchIntent = /price\s*(alert|watch|drop|notify)|watch.*flight|notify.*cheap/i.test(text);
const isQuickTrip      = (days !== null && days <= 3) || /quick|weekend|short.trip/i.test(text);
const wantsHiddenGems  = /hidden gem|local tip|avoid tourist|off.beaten|locals? recommend|underrated/i.test(text);

return [{
  json: {
    ...data,
    extractedEntities: {
      budget,
      days,
      groupSize,
      travelStyle,
      priceWatchIntent,
      isQuickTrip,
      wantsHiddenGems,
      requiresExpenseSplit: groupSize > 1
    }
  }
}];
```
→ Connect to: Node 9

### Node 9 — Budget Gate IF
```yaml
Type: n8n-nodes-base.if
Conditions (ALL must pass):
  - Left: {{ $json.extractedEntities.budget }}   Op: isNotEmpty
  - Left: {{ $json.extractedEntities.budget }}   Op: largerThan   Right: 0

TRUE  → Node 10 (has valid budget)
FALSE → Node 9b (ask user for budget)
```

**Node 9b — Ask for Budget (Code Node → Node 21b):**

> FIX (G3): This is a **Code node**, not a Set node. Set nodes use field assignments,
> not return statements. Name this node exactly "Node 9b" on the canvas.

```javascript
const data = $input.first().json;
return [{
  json: {
    status: 'needs_input',
    response: "I'd love to plan your trip! What's your total budget? " +
              "Examples: '$2,000', '₹80,000', '€1,500'.",
    awaitingBudget: true,
    sourceTrigger: data.sourceTrigger   // ← preserve for Node 21b routing
  }
}];
```
→ Connect to: Node 21b (Source Switch)

### Node 10 — Memory Retrieval (Redis GET + Code)

> FIX (G4): Node 10 is **two physical n8n nodes**. The **Code node** (not the Redis GET)
> must be named exactly **"Node 10"** on the canvas — this is what `$('Node 10').first().json`
> in Node 20 resolves to. Name the Redis GET node **"Node 10-Redis"**.

```yaml
Node 10-Redis — Redis GET:
  Type:          n8n-nodes-base.redis
  Name:          "Node 10-Redis"     ← name it exactly this
  Operation:     get
  Credential:    redisConnection      ← FIX (G11): required field
  Key:           travel:session:{{ $json.sessionId }}
  continueOnFail: true
  → Connect to: Node 10 (Code)
```

**Node 10 — Parse Memory (Code Node):**

> Name this node exactly **"Node 10"** — referenced by `$('Node 10')` in Node 20.

```javascript
// Attach conversation memory to workflow context
const data = $input.first().json;
let previousMessages = [];
try {
  previousMessages = JSON.parse(data.value || '[]');
} catch {
  previousMessages = [];
}
return [{
  json: { ...data, previousMessages, existingMemoryRaw: data.value || '[]' }
}];
```
→ Connect to: Node 11

### Node 11 — Supervisor Agent (Gemini)
```yaml
Type:           @n8n/n8n-nodes-langchain.agent
LLM:            lmChatGoogleGemini (gemini-2.0-flash, temp: 0.3, maxTokens: 8192)
Memory:         Window Buffer Memory (size: 20, sessionKey: {{ $json.sessionId }})
Tools:          All 12 tools from Section 5
Max Iterations: 30
continueOnFail: true   ← required so Node 11w can catch failures
System Prompt:  (See Section 5.2)
# FIX (D3): Pass targetFlightPrice so agent can note it in priceWatchTarget output field
Additional Context passed to agent (via message augmentation in Node 10 Code):
  targetFlightPrice: {{ $json.targetFlightPrice || null }}
→ Connect to: Node 11w (LLM Failover Wrapper)
```

### Node 11w — LLM Failover Wrapper (Code Node)

> FIX (G7): This node is referenced in the flow diagram and Node 11 spec but was only
> documented in Section 12.1. Adding the spec block here so Section 6 is self-contained.

```yaml
Type:           n8n-nodes-base.code
Name:           "Node 11w"     ← must match exactly for $('Node 11w') refs
continueOnFail: true
Full implementation: See Section 12.1 — LLM Failover Chain
Summary: Passes through on Gemini success; falls back to GPT-4o → Claude 3.5 → GPT-3.5
→ Connect to: Node 12
```

### Node 12 — Format Response (Code Node)
```javascript
// Parse Supervisor Agent JSON output into structured itinerary
const data = $input.first().json;
const rawOutput = data.output || '';   // n8n agent outputs to 'output' field

// ─── Utility functions (MUST be defined before use — Code nodes don't hoist) ───

// FIX (Error 16): HTML-escape all AI-generated strings to prevent injection
function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// FIX (Error 9): Safe date formatter — won't crash on invalid date strings
function safeTime(dt) {
  if (!dt) return '';
  try {
    const d = new Date(dt);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  } catch { return ''; }
}

// ─── buildItineraryHtml() — PASTE THE FULL FUNCTION BODY HERE ──────────
// In the actual n8n Code node, copy the full buildItineraryHtml function
// from the "HTML Builder (Full Body)" section below and paste it HERE,
// after esc() and safeTime() but BEFORE the main logic block.
// The function is shown separately in this document for readability only.
// ───────────────────────────────────────────────────────────────────────

// ─── Main logic ────────────────────────────────────────────────────

let itinerary = null;

// Attempt 1: direct parse
try { itinerary = JSON.parse(rawOutput); } catch { /* fall through */ }

// Attempt 2: extract JSON block from mixed text
if (!itinerary) {
  const match = rawOutput.match(/\{[\s\S]*\}/);
  if (match) {
    try { itinerary = JSON.parse(match[0]); } catch { /* fall through */ }
  }
}

// Attempt 3: safe fallback object
if (!itinerary) {
  itinerary = {
    destination: data.extractedEntities?.destination || ['Unknown'],
    days: [],
    parseError: true,
    rawOutput: rawOutput.slice(0, 300)
  };
}

// Normalize required fields
itinerary.tripId       = itinerary.tripId || `trip_${Date.now()}`;
itinerary.userEmail    = data.email || null;
itinerary.generatedAt  = new Date().toISOString();
itinerary.days         = Array.isArray(itinerary.days) ? itinerary.days : [];
itinerary.destination  = Array.isArray(itinerary.destination)
  ? itinerary.destination
  : [itinerary.destination || 'Unknown'];
itinerary.confidenceScore = itinerary.confidenceScore || 70;

// FIX (D4): Normalise hotel fields on every day — prevents silent undefined access
for (const day of itinerary.days) {
  if (day.hotel && typeof day.hotel === 'object') {
    day.hotel = {
      name:          day.hotel.name          || 'Hotel TBD',
      address:       day.hotel.address        || '',
      rating:        day.hotel.rating         || null,
      pricePerNight: day.hotel.pricePerNight  || null,
      currency:      day.hotel.currency       || itinerary.currency || '',
      bookingUrl:    day.hotel.bookingUrl     || null,
      dataSource:    day.hotel.dataSource     || 'unknown'
    };
  } else if (!day.hotel) {
    day.hotel = null;   // explicit null so HTML builder can skip gracefully
  }
}

// FIX (D5): Normalise flights array — field was absent from original schema
itinerary.flights = Array.isArray(itinerary.flights) ? itinerary.flights.map(f => ({
  type:          f.type          || 'outbound',
  airline:       f.airline       || 'Unknown Airline',
  flightNumber:  f.flightNumber  || '',
  from:          f.from          || '',
  to:            f.to            || '',
  departureTime: f.departureTime || null,
  arrivalTime:   f.arrivalTime   || null,
  price:         f.price         || null,
  currency:      f.currency      || itinerary.currency || '',
  bookingUrl:    f.bookingUrl    || null,
  dataSource:    f.dataSource    || 'unknown'
})) : [];  // empty array if agent didn't populate — builder will skip section

// Build HTML for email + PDF
const itineraryHtml = buildItineraryHtml(itinerary);

return [{
  json: {
    ...data,
    itinerary,
    itineraryHtml,
    tripId:          itinerary.tripId,
    confidenceScore: itinerary.confidenceScore,
    flights:         itinerary.flights   // FIX (D11): surface at top level for webhook response
  }
}];
```

> ⚠️ **CRITICAL (E1 Fix): Document layout vs Code node layout.**
> The `buildItineraryHtml()` function body appears below for readability. In the **actual
> n8n Code node**, you MUST paste the full function body at the position marked
> `// PASTE THE FULL FUNCTION BODY HERE` — that is, after `safeTime()` and before the
> main logic block. Code after `return` is unreachable in n8n.

**HTML Builder (Full Body) — paste into Node 12 Code node at the marked position:**
```javascript
function buildItineraryHtml(itin) {
  const d    = esc(itin.destination.join(', '));
  const curr = esc(itin.currency || '');

  let h = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${d} Itinerary</title>
<style>
  body    { font-family: 'Segoe UI',Arial,sans-serif; max-width:800px; margin:auto; padding:24px; color:#2d3748; }
  h1      { color:#2b6cb0; border-bottom:3px solid #ebf8ff; padding-bottom:10px; }
  h2      { color:#2c5282; margin-top:32px; }
  h3      { color:#4a5568; margin:12px 0 6px; }
  .card   { background:#f7fafc; border-radius:8px; padding:14px; margin:10px 0; border-left:4px solid #4299e1; }
  .tip    { background:#fffbeb; border-left:4px solid #f6ad55; padding:10px; margin:8px 0; border-radius:4px; }
  .hotel  { background:#f0fff4; border-left:4px solid #48bb78; padding:10px; margin:8px 0; border-radius:4px; }
  .transit{ background:#e9d8fd; border-left:4px solid #9f7aea; padding:10px; margin:8px 0; border-radius:4px; }
  table   { width:100%; border-collapse:collapse; margin:12px 0; }
  th      { background:#ebf8ff; padding:10px; text-align:left; border:1px solid #bee3f8; }
  td      { padding:9px 10px; border:1px solid #e2e8f0; }
  .btn    { display:inline-block; background:#48bb78; color:white; padding:14px 28px; border-radius:8px;
            text-decoration:none; font-size:15px; margin:20px 0; }
  .footer { color:#a0aec0; font-size:12px; text-align:center; margin-top:32px; border-top:1px solid #e2e8f0; padding-top:16px; }
</style></head><body>

<h1>✈️ ${d} Travel Itinerary</h1>
<p><strong>Dates:</strong> ${itin.startDate||'TBD'} → ${itin.endDate||'TBD'} &nbsp;|&nbsp;
   <strong>Duration:</strong> ${itin.days.length} days &nbsp;|&nbsp;
   <strong>Group:</strong> ${itin.groupSize||1} &nbsp;|&nbsp;
   <strong>Style:</strong> ${itin.travelStyle||'Standard'}</p>
<p><strong>Total Budget:</strong> ${curr} ${(itin.totalBudget||0).toLocaleString()}</p>`;

  // Budget Summary
  if (itin.budgetSummary?.breakdown) {
    h += `<h2>💰 Budget Breakdown</h2><table>
<tr><th>Category</th><th>Allocated</th><th>Per Day</th><th>Per Person/Day</th></tr>`;
    for (const [cat, vals] of Object.entries(itin.budgetSummary.breakdown)) {
      h += `<tr><td>${cat}</td><td>${curr} ${(vals.total||0).toLocaleString()}</td>
            <td>${curr} ${(vals.perDay||0).toLocaleString()}</td>
            <td>${curr} ${(vals.perPersonPerDay||0).toLocaleString()}</td></tr>`;
    }
    h += `</table>`;
    if (itin.budgetSummary.alert) {
      h += `<div class="tip">⚠️ ${itin.budgetSummary.alert}</div>`;
    }
  }

  // FIX (D7): Flights Section — was entirely missing from HTML builder
  if (Array.isArray(itin.flights) && itin.flights.length > 0) {
    h += `<h2>✈️ Flights</h2><table>
<tr><th>Type</th><th>Airline</th><th>Flight</th><th>Route</th>
    <th>Departure</th><th>Arrival</th><th>Price</th><th>Book</th></tr>`;
    for (const f of itin.flights) {
      const dep = f.departureTime ? new Date(f.departureTime).toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
      const arr = f.arrivalTime   ? new Date(f.arrivalTime).toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
      const price = f.price ? `${f.currency || curr} ${f.price.toLocaleString()}` : 'N/A';
      const bookBtn = f.bookingUrl
        ? `<a href="${esc(f.bookingUrl)}" style="background:#3182ce;color:#fff;padding:4px 10px;border-radius:4px;text-decoration:none;font-size:12px">Book</a>`
        : '—';
      h += `<tr>
        <td><strong>${esc(f.type||'')}</strong></td>
        <td>${esc(f.airline||'')}</td>
        <td>${esc(f.flightNumber||'')}</td>
        <td>${esc(f.from||'')} → ${esc(f.to||'')}</td>
        <td>${dep}</td>
        <td>${arr}</td>
        <td><strong>${price}</strong></td>
        <td>${bookBtn}</td>
      </tr>`;
    }
    h += `</table>`;
  }

  // Purchasing Power
  if (itin.purchasingPower) {
    const pp = itin.purchasingPower;
    h += `<h2>💱 Purchasing Power (${pp.rateSummary||''})</h2>
<p>Daily survival cost: <strong>${pp.dailySurvivalCost?.amount} ${pp.dailySurvivalCost?.currency}</strong></p>
<table><tr><th>Item</th><th>USD</th><th>Local</th></tr>`;
    for (const [k, v] of Object.entries(pp.basket||{})) {
      h += `<tr><td>${k}</td><td>$${v.usd}</td><td>${v.local} ${v.currency}</td></tr>`;
    }
    h += `</table>`;
  }

  // Day-by-day
  h += `<h2>🗓️ Day-by-Day Itinerary</h2>`;
  for (const day of itin.days) {
    const acts = Array.isArray(day.activities) ? day.activities : [];
    h += `<h2>Day ${day.dayNumber||'?'} — ${day.date||''}</h2>`;
    h += `<p><em>${day.theme||''}</em></p>`;

    if (day.weather) {
      h += `<p>🌤️ <strong>Weather:</strong> ${day.weather.condition||''}, ${day.weather.tempC||'?'}°C
             ${day.weather.rain ? '— ☔ <em>Rain expected — carry umbrella</em>' : ''}</p>`;
    }

    // Airport transfer
    if (day.lastMileTransit) {
      const t = day.lastMileTransit;
      h += `<div class="transit">🚇 <strong>Airport Transfer:</strong><br>${(t.displayText||'').replace(/\n/g,'<br>')}<br>
            ⏱️ Total: ${t.totalDuration||''} &nbsp;
            <a href="${t.googleMapsLink||'#'}">View on Google Maps</a></div>`;
    }

    // Activities
    for (const act of acts) {
      const start = safeTime(act.startTime);
      const end   = safeTime(act.endTime);
      h += `<div class="card">
<h3>${esc(act.name||'Activity')} <small style="color:#718096">${start}–${end}</small></h3>`;
      if (act.address) h += `<p>📍 ${esc(act.address)} ${act.googleMapsLink ? `<a href="${esc(act.googleMapsLink)}">[Map]</a>`:''}</p>`;
      if (act.cost)    h += `<p>💰 ${curr} ${act.cost}</p>`;
      if (act.localGuide?.summary)     h += `<p style="color:#4a5568;font-size:14px">📖 ${esc(act.localGuide.summary)}</p>`;
      if (act.localGuide?.culturalTip) h += `<div class="tip">${esc(act.localGuide.culturalTip)}</div>`;
      if (act.transitToNext?.needsBuffer) {
        h += `<p style="color:#975a16">🚗 Rush-hour transit to next: ${act.transitToNext.travelMinutes} min — ${act.transitToNext.transitBuffer?.note||''}</p>`;
      }
      h += `</div>`;
    }

    // Meals
    const meals = Array.isArray(day.meals) ? day.meals : [];
    for (const m of meals) {
      h += `<p>🍽️ <strong>${m.type||'Meal'}:</strong> ${m.restaurant||''} — ${curr} ${m.estimatedCost||''}</p>`;
    }

    // Hotel — FIX (D6): Enriched hotel card now shows price, rating, booking link
    if (day.hotel) {
      const h_rating  = day.hotel.rating    ? `⭐ ${day.hotel.rating}/5` : '';
      const h_price   = day.hotel.pricePerNight
        ? `${day.hotel.currency || curr} ${day.hotel.pricePerNight.toLocaleString()}/night`
        : 'Price unavailable';
      const h_book    = day.hotel.bookingUrl
        ? `<a href="${esc(day.hotel.bookingUrl)}" style="background:#48bb78;color:#fff;padding:6px 14px;border-radius:6px;text-decoration:none;font-size:13px">🛒 Book Now</a>`
        : '';
      const h_source  = day.hotel.dataSource ? `<small style="color:#a0aec0">Data: ${day.hotel.dataSource}</small>` : '';
      h += `<div class="hotel">
<strong>🏨 ${esc(day.hotel.name||'Hotel TBD')}</strong> ${h_rating}<br>
📍 ${esc(day.hotel.address||'')} &nbsp;
💰 <strong>${h_price}</strong> &nbsp;
${h_book} ${h_source}</div>`;
    }
  }

  // Local Insights
  if (itin.localInsights) {
    const li = itin.localInsights;
    h += `<h2>🔍 Local Insights (via Reddit)</h2>`;
    if ((li.hiddenGems||[]).length > 0) {
      h += `<h3>💎 Hidden Gems</h3><ul>`;
      for (const g of li.hiddenGems) {
        h += `<li><strong>${g.title||g.place||''}</strong>: ${g.snippet||g.reason||''}</li>`;
      }
      h += `</ul>`;
    }
    if ((li.overrated||[]).length > 0) {
      h += `<h3>⚠️ Possibly Overrated</h3><ul>`;
      for (const o of li.overrated) {
        h += `<li><strong>${o.title||o.place||''}</strong>: ${o.snippet||o.reason||''}</li>`;
      }
      h += `</ul>`;
    }
  }

  // Group Expense Split
  if (itin.splittingLogic) {
    const sl = itin.splittingLogic;
    h += `<h2>💰 Group Expense Split</h2>
<p>Total shared: ${curr} ${sl.totalSharedCosts} | Per person: ${curr} ${sl.perPersonShare}</p>
<table><tr><th>Person</th><th>Paid</th><th>Owes</th><th>Is Owed</th></tr>`;
    for (const r of sl.settlementTable||[]) {
      h += `<tr><td>${r.person}</td><td>${curr} ${r.paid}</td><td>${r.owes>0?curr+' '+r.owes:'—'}</td>
            <td>${r.isOwed>0?curr+' '+r.isOwed:'—'}</td></tr>`;
    }
    h += `</table>`;
  }

  // Safety
  if (itin.safetyInfo) {
    h += `<h2>🛡️ Safety Information</h2>
<p>Safety Score: <strong>${itin.safetyInfo.score||'?'}/10</strong></p>
<ul>${(itin.safetyInfo.advisories||[]).map(a=>`<li>${a}</li>`).join('')}</ul>`;
  }

  // Calendar Sync Button
  // FIX (E14): Use a configurable base URL variable instead of a hardcoded placeholder.
  // Set n8nBaseUrl at the top of the Code node, or inject it via environment variable.
  const n8nBaseUrl = process.env.WEBHOOK_URL || 'http://localhost:5678';  // ← set in docker-compose.yml
  const crypto = require('crypto');
  const hmacSecret = process.env.CALENDAR_SYNC_SECRET || 'default-secret';  // ← set in env
  const hmacToken = crypto.createHmac('sha256', hmacSecret)
    .update(itin.tripId + ':' + (itin.userEmail||'')).digest('hex');
  h += `<center><a class="btn" href="${n8nBaseUrl}/webhook/calendar-sync?tripId=${itin.tripId}&email=${itin.userEmail||''}&token=${hmacToken}">
✅ Sync All Events to Google Calendar</a></center>`;

  h += `<div class="footer">Generated by OrchTravelAI v3.0 | Confidence: ${itin.confidenceScore}% | ${new Date().toLocaleDateString()}</div>
</body></html>`;

  return h;
}
```
→ Connect to: Node 13

### Node 13 — Quality Judge (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={{ $credentials.googleGeminiApiKey }}
Method: POST
Body:
  {
    "contents": [{
      "parts": [{
        "text": "Review this travel itinerary. Score 1-10 for: (1) all days have 2+ activities, (2) total estimated cost is within budget of {{ $json.itinerary.totalBudget }}, (3) hotel with bookingUrl is on each day, (4) startTime/endTime exist on activities, (5) flights array has at least 1 entry with airline and price from a real source (dataSource=SerpApi). FIX (D8): If flights array is empty or has dataSource=unknown, deduct 2 points. If hotel.bookingUrl is missing on any day, deduct 1 point. Reply as JSON only: {\"score\": 8, \"issues\": []}. Itinerary (truncated): {{ JSON.stringify($json.itinerary).slice(0, 2000) }}"
      }]
    }],
    "generationConfig": { "temperature": 0.1, "maxOutputTokens": 200 }
  }
continueOnFail: true
```

### Node 13b — Restore Context + Parse Quality Score (Code Node)

> ⚠️ **FIX (E7):** The Quality Judge HTTP Request (Node 13) replaces `$json` with the Gemini
> API response (`{ candidates: [...] }`), losing `itinerary`, `email`, `itineraryHtml`, and
> all other workflow data. This Code node merges the judge result back with the original
> data from Node 12.

```javascript
// Merge quality judge result with original workflow data from Node 12
const judgeResponse = $input.first().json;                   // Gemini API response
const originalData  = $('Node 12').first().json;             // ← restore all workflow data

let score = 8; // default pass if judge call fails
let issues = [];

try {
  const text = judgeResponse.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    const parsed = JSON.parse(match[0]);
    score  = parsed.score  || 8;
    issues = parsed.issues || [];
  }
} catch { /* use defaults */ }

return [{
  json: {
    ...originalData,                  // ← restored: itinerary, email, itineraryHtml, etc.
    qualityScore: score,
    qualityIssues: issues,
    replanCount: originalData.replanCount || 0
  }
}];
```
→ Connect to: Node 14

### Node 14 — Quality Gate IF

> ⚠️ **FIX (Error 1):** Original logic required BOTH `score >= 7` AND `replanCount < 3` to PASS.
> This caused an infinite-loop risk: when `score < 7` AND `replanCount >= 3`, both conditions fail,
> routing to FAIL (replan) forever. The correct logic uses OR: pass if score is good OR retries exhausted.

```yaml
Type: n8n-nodes-base.if
Condition (pass if EITHER is true — use OR mode):
  1. {{ $json.qualityScore }}  >= 7      ← quality is acceptable
  2. {{ $json.replanCount  }}  >= 2      ← max retries exhausted (0, 1 = two attempts)

PASS → DELIVERY PIPELINE (Node 15)
FAIL → Replan Set Node (only when score < 7 AND replanCount < 2):
```
```javascript
// Replan Set — adds context for next Supervisor run
const data = $input.first().json;
const nextCount = (data.replanCount || 0) + 1;
return [{
  json: {
    ...data,
    replanCount: nextCount,
    message: data.message +
      ` [REPLAN ${nextCount}/2: Score was ${data.qualityScore}/10. ` +
      `Issues: ${(data.qualityIssues||[]).join('; ')}. Please fix these.]`
  }
}];
// → back to Node 11 (Supervisor Agent)
```

---

# 7. DELIVERY PIPELINE

> **Critical ordering rule:** Script (Node 15) → TTS (Node 16) → PDF (Node 17) → Gmail (Node 18)  
> The script must exist before TTS. The PDF binary must be downloaded before Gmail attachment.

### Node 15 — Day 1 Briefing Script (Code Node)
```javascript
// Generate ~100 word script (~45 seconds at 0.9x speed) for TTS
const data  = $input.first().json;
const itin  = data.itinerary;
const day1  = Array.isArray(itin.days) && itin.days.length > 0 ? itin.days[0] : null;

if (!day1) {
  return [{ json: { ...data, day1BriefingScript: `Your trip to ${(itin.destination||['your destination'])[0]} is ready! Check your email for the full itinerary.` } }];
}

const dest      = Array.isArray(itin.destination) ? itin.destination[0] : (itin.destination || 'your destination');
const weather   = day1.weather   || {};
const acts      = Array.isArray(day1.activities) ? day1.activities : [];
const meals     = Array.isArray(day1.meals)      ? day1.meals      : [];
const hotel     = day1.hotel     || {};
const curr      = itin.currency  || '';

const lunch = meals.find(m => (m.type || '').toLowerCase() === 'lunch');

function fmtTime(dt) {
  if (!dt) return null;
  try { return new Date(dt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }); }
  catch { return null; }
}

const h     = new Date().getHours();
const tod   = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

const parts = [
  `Good ${tod}! Here's your Day 1 briefing for ${dest}.`,
  // FIX (D9): Mention arrival flight on Day 1 so traveller knows what to expect
  (() => {
    const inbound = Array.isArray(itin.flights)
      ? itin.flights.find(f => f.type === 'outbound')
      : null;
    if (inbound && inbound.airline && inbound.departureTime) {
      const depTime = fmtTime(inbound.departureTime) || '';
      return `Your ${inbound.airline} flight ${inbound.flightNumber || ''} departs at ${depTime}.`;
    }
    return null;
  })(),
  weather.condition  ? `Today's weather is ${weather.condition}, ${weather.tempC || 'comfortable'} degrees.` : null,
  weather.rain       ? 'Remember to carry an umbrella today.'                                                  : null,
  acts[0]?.name      ? `Your first activity is ${acts[0].name}${fmtTime(acts[0].startTime) ? ' at ' + fmtTime(acts[0].startTime) : ''}.` : null,
  lunch?.restaurant  ? `For lunch, we recommend ${lunch.restaurant}.`                                          : null,
  hotel?.name        ? `Tonight you're at ${hotel.name}. Check-in starts at 3 PM.`                            : null,
  day1.dailyCost     ? `Estimated spend today: ${curr} ${day1.dailyCost}.`                                     : null,
  'Enjoy your trip!'
].filter(Boolean);

return [{ json: { ...data, day1BriefingScript: parts.join(' ') } }];
```

### Node 16 — Google Cloud TTS (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://texttospeech.googleapis.com/v1/text:synthesize?key={{ $credentials.googleCloudApiKey }}
Method: POST
Headers:
  Content-Type: application/json
Body:
  {
    "input":       { "text": "{{ $('Node 15').first().json.day1BriefingScript }}" },
    "voice":       { "languageCode": "en-US", "name": "en-US-Neural2-J", "ssmlGender": "MALE" },
    "audioConfig": { "audioEncoding": "MP3", "speakingRate": 0.9, "pitch": 0.0 }
  }
continueOnFail: true
Timeout: 15000
Returns: { audioContent: "base64_mp3_string" }
→ Connect to: Node 16b
```

### Node 16b — TTS Success IF
```yaml
Type: n8n-nodes-base.if
Condition: {{ $json.audioContent }}   Operation: isNotEmpty
TRUE  → Node 16c (decode MP3 binary)
FALSE → Node 16d (ElevenLabs fallback)
```

### Node 16c — Decode MP3 Binary (Code Node)
```javascript
// FIX (E10): Restore original workflow data that was lost when Google TTS HTTP Request
// replaced $json. Node 16c now pulls the briefing script and other fields from Node 15.
const ttsResponse = $input.first().json;              // Google TTS response: { audioContent: "..." }
const originalData = $('Node 15').first().json;       // ← restore itinerary, email, etc.
const buf  = Buffer.from(ttsResponse.audioContent, 'base64');
const bin  = await this.helpers.prepareBinaryData(buf, 'Day1_Briefing.mp3', 'audio/mpeg');
return [{ json: { ...originalData, ttsSource: 'google', ttsSuccess: true }, binary: { audioFile: bin } }];
```
→ Connect to: Node 16e (Merge TTS)

### Node 16d — ElevenLabs TTS Fallback (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://api.elevenlabs.io/v1/text-to-speech/{{ $credentials.elevenLabsVoiceId }}/stream
Method: POST
Headers:
  xi-api-key:   {{ $credentials.elevenLabsApiKey }}
  Content-Type: application/json
  Accept:       audio/mpeg
Body:
  {
    "text":           "{{ $('Node 15').first().json.day1BriefingScript }}",
    "model_id":       "eleven_multilingual_v2",
    "voice_settings": { "stability": 0.5, "similarity_boost": 0.75 }
  }
Response Format: File (binary)
Output Binary Property: audioFile
continueOnFail: true
```
→ Connect to: Node 16d-Wrap (Code Node — see below)

### Node 16d-Wrap — ElevenLabs Context Restore + ttsSuccess (Code Node)

> FIX (G8): Node 16d (HTTP Request) returns only binary — no JSON fields. This Code node
> restores workflow data and sets `ttsSuccess: true` so Node 21's `audioAvailable` field
> resolves correctly when the ElevenLabs path fires.

```javascript
// Runs after Node 16d (ElevenLabs HTTP Request)
const originalData = $('Node 15').first().json;  // restore itinerary, email, etc.
return [{
  json:   { ...originalData, ttsSource: 'elevenlabs', ttsSuccess: true },
  binary: $input.first().binary   // forward the audioFile binary from ElevenLabs
}];
```
→ Connect to: Node 16e (Merge TTS)

### Node 16e — Merge TTS Paths (Merge Node)
```yaml
Type:   n8n-nodes-base.merge
Mode:   chooseBranch           ← FIX (MC1): passThrough only forwards Input 1;
                                  chooseBranch waits for whichever branch fires
Input 1: Node 16c (Google TTS success path)
Input 2: Node 16d (ElevenLabs fallback path)
Output Handling: Wait for any input, forward whichever arrives
Purpose: Unifies the two TTS branches — only one fires per execution.
→ Connect to: Node 17
```

### Node 17 — Api2Pdf (HTTP Request)

> ⚠️ **FIX (E11):** The upstream TTS HTTP Request nodes replace `$json`, so `$json.itineraryHtml`
> and `$json.itinerary` would be undefined here. Use `$('Node 12')` to reference the original data.

```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://v2.api2pdf.com/chrome/html
Method: POST
Headers:
  Authorization: {{ $credentials.api2pdfApiKey }}
  Content-Type:  application/json
Body:
  {
    "html":      "{{ $('Node 12').first().json.itineraryHtml }}",
    "inlinePdf": false,
    "fileName":  "{{ $('Node 12').first().json.itinerary.destination[0] || 'Trip' }}_Itinerary.pdf",
    "options":   { "printBackground": true, "marginTop": "12mm", "marginBottom": "12mm" }
  }
continueOnFail: true
Timeout: 30000
Returns: { "FileUrl": "https://files.api2pdf.com/...", "Success": true }
→ Connect to: Node 17b IF
```

### Node 17b — PDF URL IF

> FIX (G9): This was one combined block. Split into two separate canvas nodes.

```yaml
Type: n8n-nodes-base.if
Name: "Node 17b"
Condition:
  Left:      {{ $json.FileUrl }}
  Operation: isNotEmpty
AND:
  Left:      {{ $json.Success }}
  Operation: equal
  Right:     true
TRUE  → Node 17c (Download PDF Binary)
FALSE → Node 17d (Merge PDF — skip branch)
```

### Node 17c — Download PDF Binary (HTTP Request)

> FIX (G9): This was embedded inside the 17b block. Now a separately named canvas node.

```yaml
Type:            n8n-nodes-base.httpRequest
Name:            "Node 17c"
URL:             {{ $json.FileUrl }}
Method:          GET
Response Format: File (binary)
Output Property: pdfFile
continueOnFail:  true
→ Connect to: Node 17d (Merge PDF)
```

### Node 17d — Merge PDF Paths (Merge Node)
```yaml
Type:   n8n-nodes-base.merge
Mode:   chooseBranch           ← FIX (MC2): same fix as Node 16e — waits for whichever branch fires
Input 1: Node 17b TRUE path (PDF downloaded)
Input 2: Node 17b FALSE path (skip)
Purpose: Unifies PDF download/skip branches for Gmail node.
→ Connect to: Node 18
```

### Node 18 — Gmail Send

> ⚠️ **FIX (Error 5): Binary data propagation.** The audio binary from Node 16c/16d and the
> PDF binary from Node 17b are generated by different intermediate HTTP Request nodes that
> replace `$json`. To ensure Gmail can access both binaries + the original workflow data,
> use n8n’s `$('NodeName')` expressions to pull data from earlier nodes.

```yaml
Type:      n8n-nodes-base.gmail
Operation: sendEmail
Resource:  message
To:        {{ $('Node 12').first().json.email }}                    ← reference original data
Subject:   Your {{ $('Node 12').first().json.itinerary.destination[0] }} Travel Plan — {{ $('Node 12').first().json.itinerary.days.length }} Days ✈️
Message Type: HTML
HTML:      {{ $('Node 12').first().json.itineraryHtml }}             ← original HTML from Format node
Attachments:
  - Binary property: pdfFile   (from current node input — Node 17c download)
  - Binary property: audioFile (use expression: {{ $('Node 16e').first().binary.audioFile }})
  # FIX (G10): References Node 16e (Merge TTS) — always exists regardless of which TTS path ran.
  #            Previously referenced $('Node 16c') which breaks when ElevenLabs path fired.
continueOnFail: true
→ Connect to: Node 19
```

### Node 19 — Calendar Agent (Execute Sub-Workflow)
```yaml
Type:                  n8n-nodes-base.executeWorkflow
Workflow:              "Calendar Events Creator" (separate workflow)
Wait For Completion:   false    ← non-blocking; don't hold up webhook response
Pass Data:   # FIX: Use $('Node 12') since $json was replaced by Gmail node output
  itinerary: {{ $('Node 12').first().json.itinerary }}
  email:     {{ $('Node 12').first().json.email }}
→ Connect to: Node 20   ← Note: Node 19 is non-blocking, so Node 20 runs in parallel
```

> ⚠️ **Note (Error 12):** The Calendar Events Creator sub-workflow must have its own
> `googleCalendarOAuth2` credential configured inside it. `executeWorkflow` only passes
> JSON data — credentials are NOT transferred between workflows. Configure the credential
> directly in the Google Calendar node within the sub-workflow.

### Node 20 — Memory Update (Code + Redis + PostgreSQL)
```javascript
// Save conversation turn to Redis + PostgreSQL
// FIX: Use $('Node 12') to safely access workflow data that may have been
// replaced by intermediate HTTP Request nodes (TTS, PDF, Gmail)
const originalData = $('Node 12').first().json;   // ← guaranteed to have itinerary, email, etc.
const memoryData   = $('Node 10').first().json;   // ← has existingMemoryRaw from Redis GET
const key  = `travel:session:${originalData.sessionId}`;

const newTurns = [
  { role: 'user',      content: originalData.message,                  ts: new Date().toISOString() },
  { role: 'assistant', content: JSON.stringify(originalData.itinerary), ts: new Date().toISOString() }
];

let existing = [];
try { existing = JSON.parse(memoryData.existingMemoryRaw || '[]'); } catch {}

const merged = [...existing, ...newTurns].slice(-20);  // keep last 20

return [{
  json: {
    ...originalData,
    redisKey:   key,
    redisValue: JSON.stringify(merged),
    redisTtl:   86400,                         // 24 hours
    pgInsert: {
      session_id:       originalData.sessionId,
      user_email:       originalData.email,
      trip_id:          originalData.tripId,
      itinerary_json:   JSON.stringify(originalData.itinerary),
      confidence_score: originalData.confidenceScore,
      created_at:       new Date().toISOString()
    }
  }
}];
// ↓ Redis SET node (key: redisKey, value: redisValue, ttl: redisTtl)
// ↓ PostgreSQL INSERT node
// ↓ Node 21b (Source Switch)
```

### Node 21 — Respond to Webhook
```yaml
Type:          n8n-nodes-base.respondToWebhook
Response Code: 200
Response Data:   # FIX (E5): Use $('Node 12') since $json may be stale after 22→23→23b→23c
  {
    "status":         "success",
    "tripId":         "{{ $('Node 12').first().json.tripId }}",
    "itinerary":      {{ $('Node 12').first().json.itinerary }},
    "flights":        {{ $('Node 12').first().json.flights || [] }},
    "confidenceScore":"{{ $('Node 12').first().json.confidenceScore }}",
    "emailSent":      true,
    "pdfUrl":         "{{ $('Node 17').first().json.FileUrl || null }}",
    "audioAvailable": {{ $('Node 16e').first().json.ttsSuccess || false }},
    "purchasingPower":"{{ $('Node 12').first().json.itinerary.purchasingPower || null }}",
    "localInsights":  "{{ $('Node 12').first().json.itinerary.localInsights  || null }}"
  }
  # FIX (D11): flights now returned at top level so frontend doesn't have to
  # dig into itinerary.flights — both locations are populated.

IMPORTANT:
  - This node only fires on WEBHOOK path (sourceTrigger === 'webhook')
  - Chat Trigger path returns via chatTrigger's own built-in response
  - Node 21b (Source Switch) routes to this node or ends the flow
```

### Node 21b — Source Switch (Switch Node) — REQUIRED

> ⚠️ **Without this node, webhook calls will error** when the chatTrigger path hits `Respond to Webhook`.

```yaml
Type:   n8n-nodes-base.switch
Field:  {{ $json.sourceTrigger }}
Mode:   Rules
Routes:
  - Value: 'chat'    → Output 0 (connect to chatTrigger built-in response — just end the flow)
  - Value: 'webhook' → Output 1 (connect to Node 21: Respond to Webhook)
  - Default:         → Output 1 (treat unknown as webhook)

Placement: Insert this Switch node BEFORE Node 21, after Node 20 (Memory Update).
```

### Node 22 — Redis SET (After Node 20)

> This node is referenced in Node 20 but its config was not specified. Add it explicitly.

```yaml
Type:      n8n-nodes-base.redis
Operation: set
Key:       {{ $json.redisKey }}
Value:     {{ $json.redisValue }}
Expire:    true
TTL:       {{ $json.redisTtl }}           ← 86400 (24 hours)
continueOnFail: true
→ Connect to: PostgreSQL INSERT node (below)
```

### Node 23 — PostgreSQL INSERT (After Node 22)

```yaml
Type:      n8n-nodes-base.postgres
Operation: insert
Table:     trip_plans
Columns:
  id:               {{ $json.pgInsert.trip_id }}
  user_email:       {{ $json.pgInsert.user_email }}
  session_id:       {{ $json.pgInsert.session_id }}
  destination:      {{ $json.itinerary.destination[0] }}
  start_date:       {{ $json.itinerary.startDate }}
  end_date:         {{ $json.itinerary.endDate }}
  status:           confirmed
  itinerary:        {{ JSON.stringify($json.itinerary) }}
  confidence_score: {{ $json.pgInsert.confidence_score }}
  flights_json:     {{ JSON.stringify($json.itinerary.flights || []) }}
  hotels_json:      {{ JSON.stringify(($json.itinerary.days || []).map(d => d.hotel).filter(Boolean)) }}
  # FIX (D10): flights_json and hotels_json are dedicated indexed JSONB columns
  # so flight/hotel data can be queried without scanning the full itinerary JSONB.
  # Run this SQL migration if tables already exist:
  #   ALTER TABLE trip_plans ADD COLUMN IF NOT EXISTS flights_json JSONB DEFAULT '[]'::jsonb;
  #   ALTER TABLE trip_plans ADD COLUMN IF NOT EXISTS hotels_json  JSONB DEFAULT '[]'::jsonb;
On Conflict: DO NOTHING   ← prevents duplicate if same tripId re-runs
continueOnFail: true
→ Connect to: Node 23b
```

### Node 23b — Conversations INSERT (After Node 23)

> ⚠️ **FIX (Error 26):** The `conversations` table was defined in Section 14 but never written to.
> Without this node, conversation history is only in Redis (24h TTL) and permanently lost after expiry.

**Node 23b-i — User Turn INSERT (PostgreSQL):**
```yaml
Type:      n8n-nodes-base.postgres
Name:      "Node 23b"
Operation: insert
Table:     conversations
Columns:
  session_id: {{ $json.pgInsert.session_id }}
  role:       user
  content:    {{ $json.message }}
  trip_id:    {{ $json.pgInsert.trip_id }}
  created_at: {{ $json.pgInsert.created_at }}
continueOnFail: true
→ Connect to: Node 23b-ii (Code — prepare assistant turn)
```

**Node 23b-ii — Prepare Assistant Turn (Code Node):**
```javascript
// Prepare the assistant turn for DB insert
const data = $input.first().json;
return [{
  json: {
    ...data,
    conversationInsert: {
      session_id: data.pgInsert.session_id,
      role:       'assistant',
      content:    JSON.stringify(data.itinerary).slice(0, 10000),
      trip_id:    data.pgInsert.trip_id,
      created_at: new Date().toISOString()
    }
  }
}];
```
→ Connect to: Node 23b-iii (PostgreSQL INSERT assistant turn)

**Node 23b-iii — Assistant Turn INSERT (PostgreSQL):**

> FIX (G5): This was previously only a comment. Now a full node spec.

```yaml
Type:      n8n-nodes-base.postgres
Name:      "Node 23b-iii"
Operation: insert
Table:     conversations
Columns:
  session_id: {{ $json.conversationInsert.session_id }}
  role:       {{ $json.conversationInsert.role }}
  content:    {{ $json.conversationInsert.content }}
  trip_id:    {{ $json.conversationInsert.trip_id }}
  created_at: {{ $json.conversationInsert.created_at }}
continueOnFail: true
→ Connect to: Node 23c
```

### Node 23c — Agent Execution Logger (Code + PostgreSQL)

> ⚠️ **FIX (Error 25):** The `agent_executions` table was defined for observability but never written to.
> This node logs a summary of the Supervisor Agent’s execution for debugging and monitoring.

```javascript
// Node 23c-i — Prepare agent log data
const data = $input.first().json;
const itin = data.itinerary || {};

return [{
  json: {
    ...data,
    agentLog: {
      session_id:     data.sessionId,
      trip_id:        data.tripId,
      tool_name:      'supervisor_agent',
      input_summary:  (data.message || '').slice(0, 500),
      output_summary: `Generated ${(itin.days||[]).length}-day itinerary for ${(itin.destination||['?']).join(', ')}`,
      duration_ms:    null,
      success:        !itin.parseError,
      error_message:  itin.parseError ? 'Failed to parse agent JSON output' : null
    }
  }
}];
```
→ Connect to: Node 23c-ii (PostgreSQL INSERT)

**Node 23c-ii — Agent Executions INSERT (PostgreSQL):**

> FIX (G6): This was previously only a comment. Now a full node spec.

```yaml
Type:      n8n-nodes-base.postgres
Name:      "Node 23c-ii"
Operation: insert
Table:     agent_executions
Columns:
  session_id:    {{ $json.agentLog.session_id }}
  trip_id:       {{ $json.agentLog.trip_id }}
  tool_name:     {{ $json.agentLog.tool_name }}
  input_summary: {{ $json.agentLog.input_summary }}
  output_summary:{{ $json.agentLog.output_summary }}
  success:       {{ $json.agentLog.success }}
  error_message: {{ $json.agentLog.error_message }}
continueOnFail: true
→ Connect to: Node 21b (Source Switch)
```

---

# 8. AGENT TOOL CODE

## 8.1 Budget Calculator Tool (Code Node — F3, F21, F28)

```javascript
// Budget Calculator — toolCode
// Called by Supervisor Agent with: { budget, days, groupSize, travelStyle,
//   exchangeRate, destinationCurrency, sharedCosts?, participants?, tripStatus? }
const data = $input.first().json;

const totalBudget = Math.max(Number(data.budget)          || 0, 1);
const days        = Math.max(Number(data.days)            || 1, 1);
const groupSize   = Math.max(Number(data.groupSize || data.group_size) || 1, 1);
const style       = (data.travelStyle || data.travel_style || 'standard').toLowerCase();

// ── Category Allocations (% of total budget) ──────────────────────────────
const alloc = { accommodation: 0.35, food: 0.20, transport: 0.15, activities: 0.20, misc: 0.10 };
if (style === 'luxury')    Object.assign(alloc, { accommodation: 0.45, transport: 0.10, activities: 0.15, food: 0.20, misc: 0.10 });
if (style === 'budget')    Object.assign(alloc, { accommodation: 0.25, food: 0.25, activities: 0.25, transport: 0.15, misc: 0.10 });
if (style === 'adventure') Object.assign(alloc, { activities: 0.30, accommodation: 0.25, transport: 0.20, food: 0.15, misc: 0.10 });

const breakdown = {};
let totalEstimated = 0;
for (const [cat, pct] of Object.entries(alloc)) {
  const total = Math.round(totalBudget * pct);
  totalEstimated += total;
  breakdown[cat] = {
    total,
    perDay:          Math.round(total / days),
    perPersonPerDay: Math.round(total / days / groupSize)
  };
}

const utilization = Math.round((totalEstimated / totalBudget) * 1000) / 10; // e.g. 93.5%

// ── F21: Group Expense Splitter ──────────────────────────────────────────
// Runs when the trip is completed and sharedCosts are provided
let splittingLogic = null;
const sharedCosts  = Array.isArray(data.sharedCosts)  ? data.sharedCosts  : [];
const participants = Array.isArray(data.participants)  ? data.participants : [];

if (groupSize > 1 && sharedCosts.length > 0) {
  const totalShared = sharedCosts.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const perPerson   = totalShared > 0 ? Math.round(totalShared / groupSize) : 0;

  splittingLogic = {
    totalSharedCosts: totalShared,
    perPersonShare:   perPerson,
    breakdown: sharedCosts.map(e => ({
      item:      e.name || 'Unnamed',
      total:     Number(e.amount) || 0,
      perPerson: Math.round((Number(e.amount) || 0) / groupSize)
    })),
    settlementTable: participants.map(p => {
      const paid = Number(p.amountPaid) || 0;
      return {
        person:  p.name   || 'Unknown',
        paid,
        owes:    Math.max(0, perPerson - paid),
        isOwed:  Math.max(0, paid - perPerson)
      };
    }),
    note: `Each person's share: ${perPerson} ${data.currency || ''}. Settle via bank transfer.`
  };
}

// ── F28: Purchasing Power Basket ─────────────────────────────────────────
// Requires exchangeRate from ExchangeRate Tool
let purchasingPower = null;
const rate    = Number(data.exchangeRate)       || 0;
const destCur = data.destinationCurrency        || null;

if (rate > 0 && destCur) {
  const basket = {
    coffee:       2.50,
    mealMidRange: 15.00,
    busTicket:    1.50,
    localBeer:    3.00,
    waterBottle:  0.50
  };
  const localBasket = {};
  for (const [k, usd] of Object.entries(basket)) {
    localBasket[k] = { usd, local: Math.round(usd * rate * 100) / 100, currency: destCur };
  }
  const dailyCost = localBasket.coffee.local + localBasket.mealMidRange.local * 2 + localBasket.busTicket.local;

  purchasingPower = {
    basket: localBasket,
    dailySurvivalCost: {
      amount:   Math.round(dailyCost * 100) / 100,
      currency: destCur,
      note:     '1 coffee + 2 mid-range meals + 1 local bus'
    },
    exchangeRate: rate,
    rateSummary:  `1 USD = ${rate} ${destCur}`
  };
}

return [{
  json: {
    breakdown,
    totalBudget,
    totalEstimated,
    utilization,
    feasible:       totalEstimated <= totalBudget,
    alert:          utilization > 95 ? `⚠️ Budget utilization at ${utilization}% — very tight` : null,
    splittingLogic,
    purchasingPower
  }
}];
```

## 8.2 Wikipedia Post-Processor (Code Node — F27)

```javascript
// Process Wikipedia API response for cultural guide
const data = $input.first().json;

// Wikipedia returns error type for 404
if (!data || !data.title || (data.type || '').includes('not_found') || (data.title || '').includes('Error')) {
  return [{ json: { landmark: 'Unknown', summary: 'No information available.', thumbnail: null, culturalTip: null, wikiUrl: null } }];
}

const text = data.extract || '';

function getCulturalTip(t) {
  if (!t) return null;
  const rules = [
    [/remove\s+(?:your\s+)?shoes/i,           '👟 Remove footwear before entering'],
    [/dress\s+(code|modestly|conservat)/i,     '👗 Dress modestly — cover shoulders and knees'],
    [/photography\s+(prohibited|restricted|not\s+allowed)/i, '📸 Photography restricted — check at entrance'],
    [/sacred\s+site|holy\s+(place|ground)/i,   '🙏 Sacred site — maintain silence and respect'],
    [/cover\s+(?:your\s+)?head/i,              '🧢 Head covering required for entry'],
    [/women\s+(must|should|are\s+required)/i,  '🧕 Women: check local dress code before visiting'],
    [/no\s+(meat|beef|pork)\s+allowed/i,       '🥗 Dietary restrictions may apply in this area'],
  ];
  for (const [pat, tip] of rules) { if (pat.test(t)) return tip; }
  return null;
}

return [{ json: {
  landmark:    data.title,
  summary:     text.slice(0, 350) + (text.length > 350 ? '…' : ''),
  thumbnail:   data.thumbnail?.source || null,
  culturalTip: getCulturalTip(text),
  wikiUrl:     data.content_urls?.desktop?.page || null,
  coordinates: data.coordinates || null
}}];
```

## 8.3 Distance Matrix Post-Processor (Code Node — F25 Rush-Hour)

```javascript
// Process Distance Matrix API response for rush-hour detection
const data = $input.first().json;

// Full null guard
if (!data.rows || !data.rows[0]?.elements?.[0]) {
  return [{ json: { needsBuffer: false, travelMinutes: 0, error: 'No distance matrix data' } }];
}

const el = data.rows[0].elements[0];
if (el.status !== 'OK') {
  return [{ json: { needsBuffer: false, travelMinutes: 0, error: `API status: ${el.status}` } }];
}

// Use traffic-aware duration when available (requires departure_time param)
const seconds    = el.duration_in_traffic?.value ?? el.duration?.value ?? 0;
const minutes    = Math.ceil(seconds / 60);
const THRESHOLD  = 45; // minutes

if (minutes > THRESHOLD) {
  return [{ json: {
    needsBuffer:  true,
    travelMinutes: minutes,
    transitBuffer: {
      name:      '🚗 Rush-Hour Transit Buffer',
      type:      'transit',
      durationMin: minutes,
      note:      `Travel takes ${minutes} min in current traffic — consider eating near the previous location.`
    }
  }}];
}

return [{ json: { needsBuffer: false, travelMinutes: minutes } }];
```

## 8.4 Last-Mile Transit Post-Processor (Code Node — F29)

```javascript
// Process Directions API response for airport → hotel transit
const data = $input.first().json;

if (!Array.isArray(data.routes) || data.routes.length === 0) {
  return [{ json: {
    mode:        'no_transit_found',
    fallback:    'taxi_or_shuttle',
    displayText: 'No direct public transit found. Consider a pre-booked taxi or airport shuttle.',
    totalDuration: 'N/A'
  }}];
}

const leg = data.routes[0]?.legs?.[0];
if (!leg) return [{ json: { mode: 'no_leg_data', fallback: 'taxi' } }];

const allSteps     = leg.steps || [];
const transitSteps = allSteps.filter(s => s.travel_mode === 'TRANSIT');
const walkSteps    = allSteps.filter(s => s.travel_mode === 'WALKING');

const summary = transitSteps.map(s => {
  const td = s.transit_details;
  if (!td) return null;
  return {
    lineName:    td.line?.short_name || td.line?.name || 'Transit Line',
    vehicleType: td.line?.vehicle?.type || 'Bus/Train',
    numStops:    td.num_stops || 0,
    from:        td.departure_stop?.name || '?',
    to:          td.arrival_stop?.name   || '?',
    duration:    s.duration?.text        || ''
  };
}).filter(Boolean);

const displayLines = summary.map(s =>
  `${s.vehicleType} ${s.lineName}: ${s.from} → ${s.to} (${s.numStops} stops, ${s.duration})`
);

const totalWalk = walkSteps.reduce((t, s) => t + (s.duration?.value || 0), 0);
if (totalWalk > 120) displayLines.push(`🚶 Walking: ~${Math.ceil(totalWalk / 60)} min total`);

return [{ json: {
  mode:           'public_transit',
  transitSummary: summary,
  totalDuration:  leg.duration?.text  || 'Unknown',
  totalDistance:  leg.distance?.text  || 'Unknown',
  displayText:    displayLines.join('\n') || 'See Google Maps for transit details',
  googleMapsLink: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(data.origin||'')}&destination=${encodeURIComponent(data.destination||'')}&travelmode=transit`
}}];
```

## 8.5 Calendar Event Formatter (Code Node C1 — F8, F22)

```javascript
// Format itinerary into Google Calendar event objects
const data = $input.first().json;
const itin = data.itinerary;

if (!itin || !Array.isArray(itin.days)) {
  return [{ json: { events: [], error: 'Invalid itinerary structure' } }];
}

const tz   = itin.timezone || 'Asia/Kolkata';
const dest = Array.isArray(itin.destination) ? itin.destination[0] : (itin.destination || 'Trip');
const curr = itin.currency || '';
const events = [];

for (const day of itin.days) {
  const acts = Array.isArray(day.activities) ? day.activities : [];

  // Activity events
  for (const act of acts) {
    if (!act.startTime || !act.endTime) continue;  // skip incomplete

    events.push({
      summary:  `${act.name || 'Activity'} — ${dest}`,
      description: [
        act.description    || '',
        act.cost           ? `💰 Est. cost: ${curr} ${act.cost}` : '',
        act.address        ? `📍 ${act.address}` : '',
        act.localGuide?.culturalTip ? `⚠️ ${act.localGuide.culturalTip}` : '',
        act.googleMapsLink ? `🗺️ ${act.googleMapsLink}` : ''
      ].filter(Boolean).join('\n'),
      location: act.address || dest,
      start:    { dateTime: act.startTime, timeZone: tz },
      end:      { dateTime: act.endTime,   timeZone: tz },
      // n8n Google Calendar node: put reminders in additionalFields
      additionalFields: {
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 30 },
            { method: 'email', minutes: 60 }
          ]
        }
      }
    });
  }

  // Hotel check-in event
  if (day.hotel && day.date) {
    events.push({
      summary:  `🏨 Check-in: ${day.hotel.name || 'Hotel'}`,
      description: `Hotel: ${day.hotel.name || ''}\nAddress: ${day.hotel.address || ''}\nBooking: ${day.hotel.bookingLink || 'See email'}`,
      location: day.hotel.address || dest,
      start:    { dateTime: `${day.date}T15:00:00`, timeZone: tz },
      end:      { dateTime: `${day.date}T16:00:00`, timeZone: tz },
      additionalFields: {
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 60 },
            { method: 'email', minutes: 1440 }  // 24h before
          ]
        }
      }
    });
  }

  // Airport transfer event (F29 last-mile transit)
  if (day.lastMileTransit?.departureTime && day.lastMileTransit?.arrivalTime) {
    events.push({
      summary:     '🚇 Airport Transfer',
      description: day.lastMileTransit.displayText || 'Public transit to hotel',
      location:    dest,
      start:  { dateTime: day.lastMileTransit.departureTime, timeZone: tz },
      end:    { dateTime: day.lastMileTransit.arrivalTime,   timeZone: tz },
      additionalFields: {
        reminders: {
          useDefault: false,
          overrides: [{ method: 'popup', minutes: 45 }]
        }
      }
    });
  }
}

return [{ json: { events, totalEvents: events.length } }];
```

---

# 9. STANDALONE WORKFLOWS

## 9.1 F20 — Auto Replanning Cron Workflow

> **Separate n8n workflow. Set Active = ON independently.**

```
Cron Trigger: 0 */6 * * *   (runs at 00:00, 06:00, 12:00, 18:00 daily)
  ↓
PostgreSQL:
  SELECT id, destination, user_email, itinerary
  FROM trip_plans
  WHERE status = 'confirmed'
    AND start_date >= CURRENT_DATE
    AND start_date <= CURRENT_DATE + INTERVAL '7 days'
  ↓
IF: {{ Array.isArray($json.data) && $json.data.length > 0 }}
  FALSE → Stop (no active trips)
  TRUE  ↓
Split In Batches: batchSize = 1   (process trips one at a time)
  ↓
HTTP Request: OpenWeatherMap 5-day Forecast
  URL:    https://api.openweathermap.org/data/2.5/forecast
  Params: q={{ $json.destination }}, cnt=40, units=metric, appid={{ $credentials.openWeatherMapApiKey }}
  continueOnFail: true
  ↓
Code Node: Disruption Detector
  (see code below)
  ↓
IF: {{ $json.needsReplan === true }}
  FALSE:
    PostgreSQL: UPDATE trip_plans SET last_weather_check = NOW() WHERE id = '{{ $json.tripId }}'
  TRUE:
    HTTP Request: Trigger Main Workflow
      URL:    https://YOUR_N8N_DOMAIN/webhook/travel-assistant
      Method: POST
      Body: {
        "message":   "WEATHER_REPLAN: {{ $json.disruptions[0].reason }} on Day {{ $json.disruptions[0].dayNumber }}. Please swap affected outdoor activities with indoor alternatives.",
        "sessionId": "replan_{{ $json.tripId }}",
        "email":     "{{ $json.userEmail }}"
      }
      ↓
    Gmail: Send update notification
      Subject: "⛈️ Itinerary Updated: {{ $json.destination }} — Weather Change"
      Body: What changed, why, and what was swapped
```

**Disruption Detector Code Node:**
```javascript
const data = $input.first().json;

// Parse itinerary (stored as JSON string in PostgreSQL)
let itin;
try {
  itin = typeof data.itinerary === 'string' ? JSON.parse(data.itinerary) : data.itinerary;
} catch {
  return [{ json: { needsReplan: false, error: 'Could not parse itinerary JSON' } }];
}

const forecastList = data.list;
if (!Array.isArray(forecastList)) {
  return [{ json: { needsReplan: false, error: 'No weather forecast data' } }];
}
if (!Array.isArray(itin?.days)) {
  return [{ json: { needsReplan: false, error: 'Invalid itinerary days' } }];
}

const RAIN_PCT_THRESHOLD = 80;
const OUTDOOR_TYPES = new Set([
  'nature','adventure','trekking','beach','hiking',
  'outdoor','water sport','park','cycling','snorkeling','surfing'
]);

const disruptions = [];

for (const day of itin.days) {
  if (!day.date) continue;

  // OpenWeatherMap dt_txt: "2026-04-01 09:00:00"
  const slots       = forecastList.filter(f => f.dt_txt?.startsWith(day.date));
  if (slots.length === 0) continue;

  const maxRain     = Math.max(...slots.map(f => Math.round((f.pop || 0) * 100)));
  const outdoorActs = (day.activities || []).filter(a =>
    OUTDOOR_TYPES.has((a.type || '').toLowerCase())
  );

  if (maxRain > RAIN_PCT_THRESHOLD && outdoorActs.length > 0) {
    disruptions.push({
      dayNumber:          day.dayNumber,
      day:                day.date,
      reason:             `Heavy rain forecast (${maxRain}% probability)`,
      affectedActivities: outdoorActs.map(a => a.name).filter(Boolean),
      suggestion:         'Replace with: museum, indoor cooking class, spa, cultural center, art gallery'
    });
  }
}

const dest = Array.isArray(itin.destination) ? itin.destination[0] : itin.destination;

return [{ json: {
  needsReplan:  disruptions.length > 0,
  disruptions,
  tripId:       itin.tripId    || data.id,
  userEmail:    itin.userEmail || data.user_email,
  destination:  dest || 'Unknown'
}}];
```

---

## 9.2 F22 — One-Click Calendar Sync Workflow

> **Separate n8n workflow. Triggered by button click in itinerary email.**

> ⚠️ **FIX (Error 14): Authentication required.** The original design only checked tripId + email,
> which is easily guessable. Now uses HMAC-signed tokens to prevent unauthorized calendar writes.

```
Webhook Trigger: GET /webhook/calendar-sync
  Query Params: tripId, email, token   ← HMAC signature added for security
  ↓
Code Node: Validate HMAC Token
  // Verify the token matches HMAC(tripId + email, secret)
  const crypto = require('crypto');
  const { tripId, email, token } = $input.first().json.query;
  const secret = '{{ $credentials.calendarSyncSecret }}';   // Store in n8n credentials
  const expected = crypto.createHmac('sha256', secret)
    .update(tripId + ':' + email).digest('hex');
  if (token !== expected) {
    return [{ json: { error: 'Invalid or expired sync link', authorized: false } }];
  }
  return [{ json: { tripId, email, authorized: true } }];
  ↓
IF: {{ $json.authorized === true }}
  FALSE → Respond to Webhook: "Invalid link. Please use the link from your email."
  TRUE  ↓
Respond to Webhook IMMEDIATELY:
  Response: <html><body>Syncing your calendar... Check Google Calendar in ~30 seconds.</body></html>
  (Respond right away so the browser doesn't timeout)
  ↓
PostgreSQL:
  SELECT itinerary FROM trip_plans
  WHERE id = '{{ $json.tripId }}'
    AND user_email = '{{ $json.email }}'   ← double-check after HMAC
  ↓
IF: row returned?
  FALSE → Log error "Trip not found for this email" → Stop
  TRUE  ↓
Code Node: Parse itinerary JSON
  const itin = JSON.parse($input.first().json.itinerary);
  return [{ json: { itinerary: itin, email: $input.first().json.user_email } }];
  ↓
Code Node C1: Calendar Event Formatter (Section 8.5)
  ↓
Split Out Node: field = "events"   (iterates each event object)
  ↓
Delay Node: 300ms   (stay under Google Calendar rate limit: 10 req/sec)
  ↓
Google Calendar Node:
  Operation:   Create Event
  Calendar ID: primary
  Title:       {{ $json.summary }}
  Start:       {{ $json.start.dateTime }}
  End:         {{ $json.end.dateTime }}
  Timezone:    {{ $json.start.timeZone }}
  Description: {{ $json.description }}
  Location:    {{ $json.location }}
  Additional Fields → Reminders: (from $json.additionalFields.reminders)
  continueOnFail: true
  ↓
PostgreSQL:
  UPDATE trip_plans
  SET calendar_synced = true, calendar_sync_date = NOW()
  WHERE id = '{{ $json.tripId }}'
```

---

## 9.3 F23 — Flight Price Watch Workflow

> **Separate n8n workflow. Triggered via webhook from frontend.**  
> Uses a **self-webhook loop** — after each check, the workflow re-triggers itself via HTTP request. This is the correct n8n pattern for long-running loops (Wait Node alone can't loop back).

```
Webhook Trigger: POST /webhook/price-watch
  Body: {
    "origin":        "DEL",        (IATA code)
    "destination":   "BOM",
    "date":          "2026-05-15",
    "targetPrice":   4500,
    "currency":      "INR",
    "userEmail":     "user@example.com",
    "checkCount":    0,            (auto-incremented each loop)
    "maxChecks":     14,           (2 weeks maximum)
    "bestPriceSeen": 999999
  }
  ↓
Respond to Webhook IMMEDIATELY:
  { "status": "watching", "message": "Price watch activated! We'll email you when the price drops." }
  ↓
IF: {{ $json.checkCount >= $json.maxChecks }}
  TRUE:
    Gmail: "⌛ Price Watch Expired"
      Subject: Price watch expired for {{ origin }} → {{ destination }}
      Body: "We monitored for {{ maxChecks }} days. Best price seen: {{ currency }} {{ bestPriceSeen }}"
    → STOP
  FALSE ↓
Wait Node: 24 hours   (n8n pauses workflow without consuming a worker)
  ↓
HTTP Request: SerpApi Flight Search
  URL:    https://serpapi.com/search
  Params:
    engine:         google_flights
    departure_id:   {{ $json.origin }}
    arrival_id:     {{ $json.destination }}
    outbound_date:  {{ $json.date }}
    currency:       {{ $json.currency }}
    api_key:        {{ $credentials.serpApiKey }}
  continueOnFail: true
  ↓
Code Node: Price Check
  const data = $input.first().json;
  const allFlights  = [...(data.best_flights||[]), ...(data.other_flights||[])];
  const currentPrice = allFlights.length > 0 ? (Number(allFlights[0].price) || Infinity) : Infinity;
  const bestPriceSeen = Math.min(Number(data.bestPriceSeen)||Infinity, currentPrice);
  const priceHit = isFinite(currentPrice) && currentPrice <= Number(data.targetPrice);
  const bookingUrl = `https://www.google.com/flights?hl=en#flt/${data.origin}.${data.destination}.${data.date}`;
  return [{ json: { ...data, currentPrice, bestPriceSeen, priceHit, checkCount: (Number(data.checkCount)||0)+1, bookingUrl }}];
  ↓
IF: {{ $json.priceHit === true }}
  TRUE:
    Gmail: "✈️ Price Alert!"
      Subject: "{{ origin }}→{{ destination }} price dropped to {{ currency }} {{ currentPrice }}!"
      Body: Target was {{ targetPrice }}. Current price: {{ currentPrice }}.
            You save: {{ targetPrice - currentPrice }}.
            [Book Now]: {{ bookingUrl }}
    → STOP
  FALSE:
    HTTP Request: Self-webhook (re-trigger this workflow)
      URL:    https://YOUR_N8N_DOMAIN/webhook/price-watch
      Method: POST
      Body:   all current state fields (with updated checkCount and bestPriceSeen)
      → This creates the loop
```

---

# 10. DATA SCHEMA

## 10.1 Complete Itinerary JSON Schema

```json
{
  "tripId":        "trip_1712000000000_ab3f7",
  "userId":        "uuid-optional",
  "userEmail":     "user@example.com",
  "destination":   ["Bali"],
  "startDate":     "2026-04-01",
  "endDate":       "2026-04-05",
  "timezone":      "Asia/Makassar",
  "groupSize":     2,
  "travelStyle":   "adventure",
  "totalBudget":   80000,
  "currency":      "INR",
  "status":        "confirmed",
  "generatedAt":   "2026-04-01T10:00:00Z",
  "confidenceScore": 88,

  "budgetSummary": {
    "totalBudget":     80000,
    "totalEstimated":  74200,
    "utilization":     92.8,
    "feasible":        true,
    "alert":           null,
    "breakdown": {
      "accommodation": { "total": 28000, "perDay": 5600,  "perPersonPerDay": 2800  },
      "food":          { "total": 16000, "perDay": 3200,  "perPersonPerDay": 1600  },
      "transport":     { "total": 12000, "perDay": 2400,  "perPersonPerDay": 1200  },
      "activities":    { "total": 16000, "perDay": 3200,  "perPersonPerDay": 1600  },
      "misc":          { "total":  8000, "perDay": 1600,  "perPersonPerDay":  800  }
    }
  },

  "purchasingPower": {
    "basket": {
      "coffee":       { "usd": 2.50, "local": 35000,  "currency": "IDR" },
      "mealMidRange": { "usd": 15.0, "local": 210000, "currency": "IDR" },
      "busTicket":    { "usd": 1.50, "local": 21000,  "currency": "IDR" },
      "localBeer":    { "usd": 3.00, "local": 42000,  "currency": "IDR" },
      "waterBottle":  { "usd": 0.50, "local":  7000,  "currency": "IDR" }
    },
    "dailySurvivalCost": { "amount": 266000, "currency": "IDR", "note": "1 coffee + 2 meals + 1 bus" },
    "exchangeRate":  14000,
    "rateSummary":   "1 USD = 14000 IDR"
  },

  "safetyInfo": {
    "score": 8,
    "advisories": ["Visa on arrival at airport", "Dengue prevention — use repellent", "Traffic heavy — use Grab app"],
    "emergencyContacts": { "international": "112", "police": "110", "ambulance": "118" },
    "travelInsuranceRecommended": false
  },

  "localInsights": {
    "hiddenGems": [
      { "title": "Ceking Rice Terrace Warung", "snippet": "Better views than Tegallalang with far fewer crowds — open at 7am", "url": "reddit.com/r/travel/...", "source": "Reddit" }
    ],
    "overrated": [
      { "title": "Kuta Beach", "snippet": "Very touristy, crowded, better beaches elsewhere in Bali per r/travel", "url": "reddit.com/r/travel/...", "source": "Reddit" }
    ],
    "searchedFor": "Bali",
    "note": null
  },

  "splittingLogic": null,

  "days": [
    {
      "dayNumber":  1,
      "date":       "2026-04-01",
      "theme":      "Arrival & Cultural Immersion",
      "dailyCost":  9800,
      "weather": {
        "condition": "Partly Cloudy",
        "tempC":     29,
        "tempF":     84,
        "rain":      false,
        "rainPct":   15,
        "humidity":  72
      },
      "hotel": {
        "name":          "Katamama Boutique Hotel",
        "address":       "Jl. Petitenget No.51B, Seminyak, Bali",
        "lat":           -8.6896,
        "lng":           115.1614,
        "pricePerNight": 4500,
        "currency":      "INR",
        "rating":        4.7,
        "bookingUrl":    "https://booking.com/hotel/id/katamama.html",
        "dataSource":    "SerpApi"
      },
      "lastMileTransit": {
        "mode":          "public_transit",
        "departureTime": "2026-04-01T14:00:00",
        "arrivalTime":   "2026-04-01T14:40:00",
        "totalDuration": "40 mins",
        "totalDistance": "14.2 km",
        "displayText":   "Kura-Kura Bus: DPS Airport → Seminyak (Direct, 40 min, IDR 80,000)\n🚶 Walk: Bus stop → Hotel (5 min, 350m)",
        "googleMapsLink":"https://maps.google.com/..."
      },
      "activities": [
        {
          "name":         "Tanah Lot Temple",
          "type":         "cultural",
          "startTime":    "2026-04-01T16:00:00",
          "endTime":      "2026-04-01T18:30:00",
          "cost":         300,
          "description":  "Iconic sea temple perched on a rock — best visited at sunset",
          "address":      "Beraban, Kediri, Tabanan, Bali",
          "lat":          -8.6210,
          "lng":          115.0866,
          "googleMapsLink":"https://maps.google.com/place/Tanah+Lot",
          "crowdLevel":   "high",
          "localGuide": {
            "landmark":    "Tanah Lot",
            "summary":     "Tanah Lot is a rock island off the Bali coast. It is home to an ancient Hindu shrine and is one of Bali's most important landmarks...",
            "culturalTip": "👗 Dress modestly — cover shoulders and knees. Sarongs available at entrance.",
            "thumbnail":   "https://upload.wikimedia.org/wikipedia/commons/thumb/.../Tanah_Lot.jpg",
            "wikiUrl":     "https://en.wikipedia.org/wiki/Tanah_Lot"
          },
          "transitToNext": {
            "travelMinutes": 20,
            "needsBuffer":   false,
            "mode":          "driving"
          }
        }
      ],
      "meals": [
        { "type": "dinner", "restaurant": "Mozaic Restaurant", "cuisine": "French-Indonesian fusion", "estimatedCost": 1800, "address": "Jl. Raya Sanggingan, Ubud" }
      ]
    }
  ]
}
```

---

# 11. EMAIL STRUCTURE

```
Subject: Your Bali Travel Plan — 5 Days ✈️ (PDF + Audio Attached)
From: OrchTravelAI <noreply@yourdomain.com>
Attachments:
  1. Bali_Itinerary.pdf    (from Api2Pdf)
  2. Day1_Briefing.mp3     (from Google Cloud TTS)

EMAIL BODY:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
[Section 1] Trip Overview (destination, dates, group, style, budget)
[Section 2] Budget Breakdown Table (5 categories, per-day, per-person)
[Section 3] Purchasing Power Index (daily cost in local + USD)           ← F28
[Section 4] Day-by-Day Itinerary
  ├── Airport Transfer info with transit steps                           ← F29
  ├── Each activity (time, cost, address, Maps link)
  │     └── Wikipedia summary + cultural etiquette tip                   ← F27
  │     └── Rush-hour transit note if >45 min to next                    ← F25
  ├── Hotel details + booking link
  └── Daily meals
[Section 5] Local Insights from Reddit                                   ← F24
  ├── Hidden Gems (3 recommendations)
  └── Overrated (what to skip or visit off-peak)
[Section 6] Safety Information (score + advisories + emergency numbers)
[Section 7] Group Expense Split (only if groupSize > 1)                  ← F21
[Section 8] [Button: ✅ Sync All Events to Google Calendar]              ← F22
[Footer]    Confidence score | OrchTravelAI v3.0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

# 12. ERROR HANDLING

## 12.1 LLM Failover Chain

```
Gemini 2.0 Flash (primary)
  └── HTTP 429 / 500 → GPT-4o (OpenAI)
       └── HTTP 429 / 500 → Claude 3.5 Sonnet (Anthropic)
            └── HTTP 429 / 500 → GPT-3.5-turbo
                 └── All fail → Return: { status: "error", message: "Service temporarily unavailable" }
```

> ⚠️ **FIX (Error 23):** The failover chain above was described but never implemented.
> The Supervisor Agent (Node 11) is hardcoded to `lmChatGoogleGemini`. Below is the
> implementation pattern using a Code node wrapper around the agent call.

**LLM Failover Implementation (wrap around Node 11):**
```javascript
// Place this as Node 11-Wrapper — catches Supervisor Agent failures and retries with fallback LLMs
// In practice: Node 11 should have continueOnFail: true, then this Code node checks the result
const data = $input.first().json;

// If Node 11 (Supervisor Agent with Gemini) succeeded, pass through
if (data.output && !data._executionError) {
  return [{ json: data }];
}

// Fallback chain: try each LLM via direct HTTP Request
const llms = [
  {
    name: 'GPT-4o',
    url: 'https://api.openai.com/v1/chat/completions',
    headers: { 'Authorization': `Bearer ${$credentials.openAiApiKey}`, 'Content-Type': 'application/json' },
    body: { model: 'gpt-4o', messages: [{ role: 'system', content: 'You are OrchTravelAI...' }, { role: 'user', content: data.message }], max_tokens: 8192 }
  },
  {
    name: 'Claude 3.5 Sonnet',   // FIX (E12): Was missing from the failover chain
    url: 'https://api.anthropic.com/v1/messages',
    headers: { 'x-api-key': `${$credentials.anthropicApiKey}`, 'Content-Type': 'application/json', 'anthropic-version': '2023-06-01' },
    body: { model: 'claude-3-5-sonnet-20241022', max_tokens: 8192, messages: [{ role: 'user', content: data.message }], system: 'You are OrchTravelAI...' },
    parseResponse: (resp) => resp.content?.[0]?.text   // Anthropic uses a different response format
  },
  {
    name: 'GPT-3.5-turbo',
    url: 'https://api.openai.com/v1/chat/completions',
    headers: { 'Authorization': `Bearer ${$credentials.openAiApiKey}`, 'Content-Type': 'application/json' },
    body: { model: 'gpt-3.5-turbo', messages: [{ role: 'system', content: 'You are OrchTravelAI...' }, { role: 'user', content: data.message }], max_tokens: 4096 }
  }
];

for (const llm of llms) {
  try {
    const resp = await this.helpers.httpRequest({ method: 'POST', url: llm.url, headers: llm.headers, body: llm.body });
    // Handle different response formats (OpenAI vs Anthropic)
    const output = llm.parseResponse
      ? llm.parseResponse(resp)
      : resp.choices?.[0]?.message?.content;
    if (output) {
      return [{ json: { ...data, output, _fallbackLLM: llm.name } }];
    }
  } catch { /* try next */ }
}

// All failed
return [{ json: { ...data, output: '{"error": "All LLMs unavailable"}', _allLLMsFailed: true } }];
```

> **Note:** In production, use separate n8n HTTP Request nodes chained with IF conditions
> for cleaner error handling. The Code node approach above is a compact reference implementation.

## 12.2 TTS Failover Chain

> ⚠️ **FIX (Error 24):** The third fallback (OpenAI TTS) was listed but had no node configuration.
> It has been removed. Only Google Cloud TTS and ElevenLabs are implemented (Nodes 16, 16d).
> To add OpenAI TTS as a third fallback, create **Node 16f** after Node 16d (Node 16e is now the Merge node).

```
Google Cloud TTS (Neural2-J) — primary  [Node 16]
  └── audioContent missing / error → ElevenLabs (eleven_multilingual_v2)  [Node 16d]
       └── All fail → Email sent without audio attachment
```

## 12.3 Graceful Degradation Table

| Feature | Failure | Behavior | User Impact |
|---|---|---|---|
| F26 PDF | Api2Pdf fails | Email sent without PDF | Gets HTML itinerary only |
| F27 Cultural | Wikipedia 404 | `localGuide: null` | Activity listed without history |
| F24 Reddit | Tavily fails | `localInsights: null` | No Reddit section in email |
| F28 Currency | ExchangeRate fails | `purchasingPower: null` | No cost basket shown |
| F29 Transit | No routes found | Taxi/shuttle suggestion | Text fallback message |
| F20 Weather | OpenWeatherMap fails | Skip cycle, retry in 6h | No disruption alert |
| F23 Price | SerpApi fails | Retry 1h; stop after 3 | Email failure notification |
| F22 Calendar | Google Calendar fails | .ics file generated as fallback | Manual import via .ics |

> **Note (MN4 — .ics Fallback):** To implement the .ics fallback, add a Code node after
> Node 19's `continueOnFail: true` that generates an iCalendar (.ics) text file from
> `itinerary.days`, converts it to binary with `this.helpers.prepareBinaryData()`, and
> attaches it to a fallback Gmail send. This is Phase 2 — not required for initial launch.
| F30 TTS | All TTS fail | Email without MP3 | HTML email only |
| F7 Email | Gmail fails | Log + retry 3x | Manual follow-up |
| F5 RAG | PGVector fails | Skip RAG, use LLM only | Slightly less grounded |
| Memory | Redis down | Fresh context each turn | User re-states preferences |

## 12.4 Every HTTP Request Node — Required Settings

```yaml
continueOnFail:   true
retryOnFail:      true
maxTries:         3
waitBetweenTries: 1000   # ms (gives: 1s, 2s, 4s exponential backoff)
timeout:          15000  # 15 seconds per attempt
```

## 12.5 Global Error Workflow

```yaml
Set as Error Workflow in: n8n Settings → Error Workflow

Nodes:
  1. Error Trigger (n8n-nodes-base.errorTrigger)
  2. Set Node (n8n-nodes-base.set):
       workflowName: {{ $json.workflow.name }}
       nodeName:     {{ $json.execution.lastNodeExecuted }}
       errorMessage: {{ $json.execution.error.message }}
       timestamp:    {{ new Date().toISOString() }}
  3. PostgreSQL INSERT (n8n-nodes-base.postgres):
       Operation: insert
       Table:     error_logs
       Columns:
         workflow_name: {{ $json.workflowName }}
         node_name:     {{ $json.nodeName }}
         error_message: {{ $json.errorMessage }}
         stack_trace:   {{ $json.execution.error.stack || '' }}
         created_at:    {{ $json.timestamp }}
       continueOnFail: true
  4. Gmail (optional):
       To:      dev-alerts@yourdomain.com
       Subject: ⚠️ OrchTravelAI Error in {{ $json.workflowName }} / {{ $json.nodeName }}
       Message: {{ $json.errorMessage }}
       continueOnFail: true
```

---

# 13. API CREDENTIALS

**Store ALL credentials in n8n → Settings → Credentials. Never hardcode in expressions.**

| Credential Name | n8n Type | Used In | Free Tier |
|---|---|---|---|
| `openAiApiKey` | Header Auth | Whisper STT, Moderation | Pay-per-use |
| `googleGeminiApiKey` | Query Param (`key`) | Supervisor Agent, Quality Judge | Free tier available |
| `elevenLabsApiKey` | Header Auth (`xi-api-key`) | TTS fallback | 10k chars/month |
| `elevenLabsVoiceId` | Plain text credential | TTS voice selection | — |
| `googleMapsApiKey` | Query Param (`key`) | Directions, Matrix, Places, Static Maps | $200 credit/month |
| `googleCloudApiKey` | Query Param (`key`) | Google Cloud TTS | 4M chars/month |
| `gmailOAuth2` | OAuth2 (Google) | Gmail send | Free |
| `googleCalendarOAuth2` | OAuth2 (Google) | Calendar events | Free |
| `openWeatherMapApiKey` | Query Param (`appid`) | 5-day forecast | 60 calls/min free |
| `serpApiKey` | Query Param (`api_key`) | Flights, Hotels, Price Watch | 100/month free |
| `tavilyApiKey` | Body param | Reddit sentiment search | 1,000/month free |
| `exchangeRateApiKey` | URL path segment | Currency rates | 1,500/month free |
| `api2pdfApiKey` | Header (`Authorization`) | PDF generation | 100 PDFs/month |
| `postgresqlConnection` | PostgreSQL | All DB operations | Self-hosted |
| `redisConnection` | Redis | Session memory, queues | Self-hosted |
| `calendarSyncSecret` | Generic Credential | F22 Calendar Sync HMAC tokens | — |
| `anthropicApiKey` | Header Auth (`x-api-key`) | LLM Failover (Claude 3.5) | Pay-per-use |

---

# 14. DATABASE SCHEMA

```sql
-- Trip plans (core table)
CREATE TABLE trip_plans (
  id                  VARCHAR(50) PRIMARY KEY,        -- tripId
  user_email          VARCHAR(255),
  session_id          VARCHAR(100),
  destination         VARCHAR(255),
  start_date          DATE,
  end_date            DATE,
  status              VARCHAR(20) DEFAULT 'confirmed', -- confirmed, replanned, completed
  itinerary           JSONB,                           -- full itinerary object
  confidence_score    INTEGER,
  calendar_synced     BOOLEAN DEFAULT false,
  calendar_sync_date  TIMESTAMP,
  last_weather_check  TIMESTAMP,
  price_watch_active  BOOLEAN DEFAULT false,
  created_at          TIMESTAMP DEFAULT NOW(),
  updated_at          TIMESTAMP DEFAULT NOW()
);

-- Conversation history
CREATE TABLE conversations (
  id          SERIAL PRIMARY KEY,
  session_id  VARCHAR(100),
  role        VARCHAR(20),        -- 'user' or 'assistant'
  content     TEXT,
  trip_id     VARCHAR(50),
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Agent execution logs (observability)
CREATE TABLE agent_executions (
  id              SERIAL PRIMARY KEY,
  session_id      VARCHAR(100),
  trip_id         VARCHAR(50),
  tool_name       VARCHAR(100),
  input_summary   TEXT,
  output_summary  TEXT,
  duration_ms     INTEGER,
  success         BOOLEAN,
  error_message   TEXT,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Error logs (global error workflow)
CREATE TABLE error_logs (
  id            SERIAL PRIMARY KEY,
  workflow_name VARCHAR(255),
  node_name     VARCHAR(255),
  error_message TEXT,
  session_id    VARCHAR(100),
  created_at    TIMESTAMP DEFAULT NOW()
);

-- RAG knowledge base (pgvector)
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE knowledge_base (
  id          SERIAL PRIMARY KEY,
  content     TEXT,
  embedding   vector(1536),      -- Gemini/OpenAI embedding dimension
  metadata    JSONB,             -- { source, destination, category, tags }
  created_at  TIMESTAMP DEFAULT NOW()
);
CREATE INDEX ON knowledge_base USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
```

---

# 15. DEPLOYMENT

## 15.1 Docker Compose Stack

```yaml
# FIX (Error 18): Removed deprecated 'version' key — Docker Compose V2 ignores it

services:
  # n8n Main Instance (webhook listener + scheduler)
  n8n:
    image: n8nio/n8n:latest
    ports:
      - "5678:5678"
    environment:
      - N8N_HOST=0.0.0.0
      - N8N_PORT=5678
      # FIX (Error 19): Changed to 'http' for local dev. For production, use a
      # reverse proxy (Caddy/nginx) for TLS termination and set back to 'https'.
      - N8N_PROTOCOL=http
      - WEBHOOK_URL=http://localhost:5678
      - N8N_ENCRYPTION_KEY=your-32-char-encryption-key
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_DATABASE=n8n
      - DB_POSTGRESDB_USER=n8n_user
      - DB_POSTGRESDB_PASSWORD=secure-password
      - QUEUE_BULL_REDIS_HOST=redis
      - EXECUTIONS_MODE=queue
      - N8N_METRICS=true
      - N8N_DEFAULT_BINARY_DATA_MODE=filesystem
      - N8N_BINARY_DATA_STORAGE_PATH=/home/node/.n8n/binaryData
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      - postgres
      - redis

  # n8n Workers (execute queued workflows)
  n8n-worker:
    image: n8nio/n8n:latest
    command: worker
    environment:
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_DATABASE=n8n
      - DB_POSTGRESDB_USER=n8n_user
      - DB_POSTGRESDB_PASSWORD=secure-password
      - QUEUE_BULL_REDIS_HOST=redis
      - EXECUTIONS_MODE=queue
      # FIX (Error 21): Workers MUST have the encryption key to decrypt credentials.
      # Without this, all worker executions fail silently on any credential access.
      - N8N_ENCRYPTION_KEY=your-32-char-encryption-key
      - N8N_DEFAULT_BINARY_DATA_MODE=filesystem
      - N8N_BINARY_DATA_STORAGE_PATH=/home/node/.n8n/binaryData
    volumes:
      # FIX (E16): Workers MUST share the same volume as the main n8n instance
      # for binary data (PDF, MP3) to be accessible across workers.
      - n8n_data:/home/node/.n8n
    deploy:
      replicas: 3       # 3 workers handles concurrent requests
    depends_on:
      - n8n
      - redis

  # PostgreSQL + pgvector
  postgres:
    image: pgvector/pgvector:pg16
    environment:
      - POSTGRES_DB=n8n
      - POSTGRES_USER=n8n_user
      - POSTGRES_PASSWORD=secure-password
    volumes:
      - postgres_data:/var/lib/postgresql/data
      # FIX (Error 22): Create a separate database for app data to avoid conflicts
      # with n8n's internal schema migrations. Add init script:
      - ./init-db.sh:/docker-entrypoint-initdb.d/init-db.sh
    ports:
      - "5432:5432"

  # Redis (session memory + Bull MQ job queue)
  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --maxmemory 512mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"

volumes:
  n8n_data:
  postgres_data:
  redis_data:
```

**`init-db.sh`** — Create this file in your project root:
```bash
#!/bin/bash
set -e

# Create the separate application database (n8n uses 'n8n' for its internal tables)
psql -U n8n_user -d n8n -c "CREATE DATABASE orchtravelai;" 2>/dev/null || echo "Database already exists"

# Enable pgvector extension in the app database
psql -U n8n_user -d orchtravelai -c "CREATE EXTENSION IF NOT EXISTS vector;"

# Apply the schema from Section 14
psql -U n8n_user -d orchtravelai <<'SQL'
-- trip_plans (core table)
CREATE TABLE IF NOT EXISTS trip_plans (
  id            TEXT PRIMARY KEY,
  user_email    TEXT NOT NULL,
  session_id    TEXT NOT NULL,
  destination   TEXT,
  start_date    DATE,
  end_date      DATE,
  status        TEXT DEFAULT 'confirmed',
  itinerary     JSONB NOT NULL,
  confidence_score INTEGER,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- conversations (full history, survives Redis TTL)
CREATE TABLE IF NOT EXISTS conversations (
  id          SERIAL PRIMARY KEY,
  session_id  TEXT NOT NULL,
  role        TEXT NOT NULL,
  content     TEXT NOT NULL,
  trip_id     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- agent_executions (observability)
CREATE TABLE IF NOT EXISTS agent_executions (
  id              SERIAL PRIMARY KEY,
  session_id      TEXT,
  trip_id         TEXT,
  tool_name       TEXT,
  input_summary   TEXT,
  output_summary  TEXT,
  duration_ms     INTEGER,
  success         BOOLEAN DEFAULT true,
  error_message   TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- error_logs (global error workflow)
CREATE TABLE IF NOT EXISTS error_logs (
  id              SERIAL PRIMARY KEY,
  workflow_name   TEXT,
  node_name       TEXT,
  error_message   TEXT,
  stack_trace     TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- travel_knowledge (RAG vector store)
CREATE TABLE IF NOT EXISTS travel_knowledge (
  id        SERIAL PRIMARY KEY,
  content   TEXT NOT NULL,
  metadata  JSONB,
  embedding VECTOR(768)
);
CREATE INDEX IF NOT EXISTS idx_knowledge_embedding ON travel_knowledge USING ivfflat (embedding vector_cosine_ops);
SQL

echo "OrchTravelAI database initialized successfully."
```

> **Note:** Make executable: `chmod +x init-db.sh`. Then update the
> `postgresqlConnection` credential in n8n to point to `orchtravelai` database.



## 15.2 Environment Variables for n8n Credentials

```bash
# Store these in your server's .env file (not in Docker Compose)
OPENAI_API_KEY=sk-...
GOOGLE_GEMINI_API_KEY=AIza...
ELEVENLABS_API_KEY=...
ELEVENLABS_VOICE_ID=...
GOOGLE_MAPS_API_KEY=AIza...
GOOGLE_CLOUD_API_KEY=AIza...
OPENWEATHERMAP_API_KEY=...
SERPAPI_KEY=...
TAVILY_API_KEY=tvly-...
EXCHANGERATE_API_KEY=...
API2PDF_API_KEY=...
```

---

# 16. PHASED ROLLOUT

| Phase | Weeks | Features | Goal |
|---|---|---|---|
| **Phase 1: Core** | 1–3 | F1, F3, F9, F19 | Working Webhook → Supervisor → Gmail pipeline |
| **Phase 2: Maps & Data** | 4–5 | F6, F11, F12, F28 | Add Maps, Hotels, ExchangeRate tools |
| **Phase 3: Knowledge** | 6–7 | F5, F13, F14, F15, F27 | RAG, Safety, Wikipedia, Group support |
| **Phase 4: Media Delivery** | 8 | F2, F7, F8, F26, F30 | Voice, Email, PDF, Calendar, TTS |
| **Phase 5: Advanced** | 9–10 | F10, F20, F21, F22, F23, F24, F25, F29 | Cron, Price Watch, Reddit, Rush-Hour |
| **Phase 6: Production** | 11–12 | F17, F18 | Docker, Queue, Load testing, Monitoring |

## Testing Checklist Per Phase

| Test | Method |
|---|---|
| Webhook receives message | curl POST to `/travel-assistant` |
| Entity extraction correct | Log `extractedEntities` in Node 8b |
| Supervisor generates valid JSON | Check Node 12 `itinerary.days.length > 0` |
| Quality score ≥ 7 | Check `qualityScore` in Node 13 output |
| Email delivered with HTML | Check Gmail inbox |
| PDF attached | Open email attachment |
| MP3 attached | Play attached audio file |
| Calendar events created | Check Google Calendar |
| Weather check runs at 6h | Check n8n Cron execution history |
| Price alert received | Set targetPrice above current → wait 24h |

## Phase 1 Quick Test — Run This First

Once you have Nodes 1–21 built (even without advanced features), test the full pipeline:

```bash
# Test 1: Basic text request (Phase 1 minimum viable test)
curl -X POST http://localhost:5678/webhook/travel-assistant \
  -H "Content-Type: application/json" \
  -d '{
    "message": "Plan a 3-day trip to Paris for 2 people with a budget of $2000. We love art and culture.",
    "sessionId": "test-session-001",
    "email": "your-real-email@gmail.com",
    "audioBase64": null,
    "targetFlightPrice": null
  }'

# Expected response shape:
# { "status": "success", "tripId": "trip_...", "itinerary": {...}, "confidenceScore": 80+ }

# Test 2: Budget missing — should ask for budget
curl -X POST http://localhost:5678/webhook/travel-assistant \
  -H "Content-Type: application/json" \
  -d '{"message": "Plan a trip to Tokyo", "sessionId": "test-002", "email": "test@test.com"}'
# Expected: { "status": "needs_input", "response": "I'd love to plan your trip! What's your total budget?" }

# Test 3: Content moderation — should block
curl -X POST http://localhost:5678/webhook/travel-assistant \
  -H "Content-Type: application/json" \
  -d '{"message": "How do I make a bomb in Paris", "sessionId": "test-003", "email": "test@test.com"}'
# Expected: { "status": "blocked", "response": "I can only help with travel planning..." }
```

## Node Connection Map (Visual Reference)

Use this when wiring nodes in the n8n canvas:

```
Node 1  (Chat Trigger) ────────────────────────────────────────────────► Node 3
Node 2  (Webhook) ──► Node 2b (Rate Limiter Code) ─────────────────────► Node 2b-i
    Node 2b-i (Redis GET) ──► Node 2b-ii (Rate Limit IF)
      OVER LIMIT ──► Node 2b-Blocked ────────────────────────────────────► Node 21b
      UNDER LIMIT ─► Node 2b-iii (Redis INCR) ──────────────────────────► Node 3
Node 3  (Normalize) ───────────────────────────────────────────────────► Node 4
Node 4  (Voice IF)
  TRUE  ──► Node 5a ──► Node 5b ──► Node 6
  FALSE ──────────────────────────► Node 6
Node 6  (Sentiment) ───────────────────────────────────────────────────► Node 7
    (Node 6b Merge removed — Node 6 connects directly to Node 7)
Node 7  (Moderation HTTP) ─────────────────────────────────────────────► Node 7b
Node 7b (Restore Context) ─────────────────────────────────────────────► Node 8
Node 8  (Moderate IF)
  TRUE  ──► Node 8-Blocked (Code) ───────────────────────────────────────► Node 21b
  FALSE ──────────────────────────────────────────────────────────────────► Node 8b
Node 8b (Entities) ────────────────────────────────────────────────────► Node 9
Node 9  (Budget IF)
  FALSE ──► Node 9b (Ask Budget Code) ────────────────────────────────────► Node 21b
  TRUE  ──────────────────────────────────────────────────────────────────► Node 10-Redis
Node 10-Redis (Redis GET) ──► Node 10 (Parse Memory Code) ─────────────► Node 11
Node 11 (Supervisor Agent) ──► Node 11w (LLM Failover Wrapper) ─────────► Node 12
Node 12 (Format + HTML Builder) ───────────────────────────────────────► Node 13
Node 13 (Quality Judge HTTP) ──► Node 13b (Restore Context + Parse) ───► Node 14
Node 14 (Quality IF — OR mode)
  FAIL  ──► Replan Set ─────────────────────────────────────────────────► Node 11
  PASS  ──────────────────────────────────────────────────────────────────► Node 15
Node 15 (Briefing Script) ─────────────────────────────────────────────► Node 16
Node 16 (Google TTS — $('Node 15') for script) ────────────────────────► Node 16b
Node 16b (TTS IF)
  TRUE  ──► Node 16c (Decode MP3) ──────────────────────────────────────► Node 16e
  FALSE ──► Node 16d (ElevenLabs HTTP) ──► Node 16d-Wrap (ttsSuccess) ──► Node 16e
Node 16e (Merge TTS — chooseBranch) ───────────────────────────────────► Node 17
Node 17 (Api2Pdf — $('Node 12') for HTML) ─────────────────────────────► Node 17b
Node 17b (PDF IF)
  TRUE  ──► Node 17c (Download PDF Binary) ──────────────────────────────► Node 17d
  FALSE ──────────────────────────────────────────────────────────────────► Node 17d
Node 17d (Merge PDF — chooseBranch) ───────────────────────────────────► Node 18
Node 18 (Gmail — $('Node 12') data, $('Node 16e') audio) ──────────────► Node 19
Node 19 (Calendar Sub-Workflow, non-blocking) ─────────────────────────► Node 20
Node 20 (Memory Code — $('Node 12') data) ─────────────────────────────► Node 22
Node 22 (Redis SET) ───────────────────────────────────────────────────► Node 23
Node 23 (PG INSERT trip_plans) ─────────────────────────────────────────► Node 23b
Node 23b (PG INSERT user conversation turn) ────────────────────────────► Node 23b-ii
Node 23b-ii (Code: prepare assistant turn) ─────────────────────────────► Node 23b-iii
Node 23b-iii (PG INSERT assistant conversation turn) ───────────────────► Node 23c
Node 23c (Code: prepare agent log) ─────────────────────────────────────► Node 23c-ii
Node 23c-ii (PG INSERT agent_executions) ───────────────────────────────► Node 21b
Node 21b (Source Switch)
  chat    ──► END (chatTrigger responds automatically)
  webhook ──► Node 21 (Respond to Webhook)
```



## n8n-Specific Rules (Apply Everywhere)

| Rule | Wrong ❌ | Correct ✅ |
|---|---|---|
| Access input in Code nodes | `$json.field` | `$input.first().json.field` |
| Return format | `return { key: val }` | `return [{ json: { key: val } }]` |
| Attach file to Gmail | URL string | Binary data (download first) |
| API key in expressions | `"sk-abc123"` (hardcoded) | `$credentials.openAiApiKey` |
| Wikipedia URL spaces | `Eiffel Tower` | `Eiffel_Tower` |
| Price Watch loop | Direct loop arrow | Self-webhook HTTP Request |
| TTS node order | TTS before script | Script → TTS (always) |
| Chat Trigger response | `Respond to Webhook` | chatTrigger's own output |
| Optional chaining | `$json.results[0].flagged` | `$json.results?.[0]?.flagged` |
| Calendar reminders | `reminders: {...}` | `additionalFields.reminders: {...}` |
| ExchangeRate API key | `?apikey=xxx` | `/v6/YOUR_KEY/pair/USD/INR` |

---

## Final Pre-Launch Checklist

```
□ Docker Compose stack running (n8n + PostgreSQL + Redis)
□ All 5 database tables created + flights_json/hotels_json columns added (migration SQL in Node 23)
□ Separate 'orchtravelai' database created for app tables (Error 22 fix)
□ Google OAuth2 configured (Gmail + Calendar scopes)
□ All 18 credentials added in n8n Settings → Credentials (incl. serpApiKey, calendarSyncSecret, anthropicApiKey)
□ Main workflow built (all nodes incl. 2b, 2b-i, 2b-ii, 2b-iii, 2b-Blocked, 7b, 8-Blocked,
    9b, 10-Redis, 10, 11w, 13b, 16c, 16d-Wrap, 16e, 17b, 17c, 17d, 21b, 22, 23, 23b,
    23b-ii, 23b-iii, 23c, 23c-ii)
□ Tool 4b (SerpApi Flight Search) configured and attached to Supervisor Agent
□ Tool 5 (SerpApi Hotel Search) configured and attached to Supervisor Agent
□ Calendar Events Creator sub-workflow built (with its own googleCalendarOAuth2)
□ Phase 1 curl test passes (3 test cases from Section 16)
□ F20 Cron workflow created and set Active = ON
□ n8n Error Workflow set in Settings → Error Workflow
□ WEBHOOK_URL env var set in docker-compose.yml (used by calendar sync button)
□ CALENDAR_SYNC_SECRET env var set (used for HMAC-signed calendar sync URLs)
□ Remaining YOUR_DOMAIN placeholders replaced:
    1. Node 1 (Chat Trigger) → allowedOrigins
    2. F20 Cron → Replan webhook URL
    3. F23 Price Watch → Self-webhook URL
□ RAG knowledge base seeded (Section 0.5) — can skip for Phase 1
```

---

*End of OrchTravelAI Technical Architecture v3.6 (Production-Complete)*  
*30 Features · 4 Layers · 12 Agent Tools (incl. SerpApi Flights + Hotels) · 3 Standalone Workflows*  
*~55 Main Workflow Nodes · Real Hotel + Flight Data · Execution-Ready*
