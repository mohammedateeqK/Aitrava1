# OrchTravelAI â€” Complete Technical Architecture (FIXED v3.2)
### Node-Orchestrated Agentic Travel Planning System

**Version:** 3.2.4 â€” Final (50 Fixes Applied)  
**Stack:** n8n Â· Gemini 2.0 Â· PostgreSQL Â· Redis Â· Google APIs  
**Features:** 30 (F1â€“F30)  
**Date:** April 2026

---

## âš ï¸ FIXES APPLIED (v3.1 â†’ v3.2)

| # | Location | Error Type | Fix Applied |
|---|---|---|---|
| 1 | Voice Detection/Merge/Sentiment | **BROKEN FLOW** â€” Sentiment Analysis had two inputs (Code nodes can't merge) | Moved Merge BEFORE Sentiment Analysis; both STT and text paths feed Merge first |
| 2 | Merge Voice + Text Paths | **WRONG MERGE MODE** â€” `Append` drops data on single-branch execution | Changed to `chooseBranch` â†’ `passThrough` pattern |
| 3 | Supervisor Agent / Quality Gate | **IMPOSSIBLE LOOP** â€” n8n cannot draw arrows backwards in standard workflows | n8n v1.x supports backwards connections natively. Wire Replan â†’ Supervisor Agent directly on canvas. replanCount counter enforces max 2 retries. |
| 4 | Format Itinerary + Build HTML | **HOISTING BUG** â€” `buildItineraryHtml()` called before declaration | Moved function declaration to top of Code node |
| 5 | Quality Judge â€” Gemini Scorer | **INVALID JSON BODY** â€” `JSON.stringify($json.itinerary).slice()` inside JSON literal | Fixed to use string expression in `text` field; escaped properly |
| 6 | Quality Gate â€” Pass or Replan? | **INVERTED LOGIC** â€” "BOTH TRUE â†’ replan" but FAIL path was mislabeled | Clarified: TRUE output = replan, FALSE output = delivery pipeline |
| 7 | TTS Successful?/Decode/ElevenLabs | **MISSING MERGE** â€” Both TTS branches fed Api2Pdf directly without merging binary | Added explicit Merge TTS Paths node after both TTS branches |
| 8 | PDF Generated Successfully? | **MISSING MERGE** â€” Both PDF branches (TRUE/FALSE) had no merge before Gmail | Added Merge PDF Paths node after PDF download + skip paths |
| 9 | Download PDF Binary | **BROKEN BINARY REF** â€” `$('Node 16c').first()` fails if node ran on other branch | Replaced with `$input.all()` binary inspection across current item |
| 10 | Gmail â€” Send Itinerary Email | **GMAIL ATTACH ERROR** â€” Binary properties listed as strings, not expressions | Corrected attachment expressions and added null-guard Set node |
| 11 | Memory Update/Redis SET/PostgreSQL | **MISSING NODE CONFIG** â€” Redis SET and PG INSERT were incomplete | Added full YAML configuration for both nodes |
| 12 | Respond to Webhook | **MISSING SOURCE SWITCH** â€” Route by Source mentioned but never wired into flow diagram | Fully wired Route by Source into every diverging path |
| 13 | Has Valid Budget? | **NULL vs EMPTY** â€” `isNotEmpty` doesn't catch `null` from regex miss | Changed condition to `isNotNull` AND `largerThan 0` |
| 14 | Extract Entities â€” NLP Parser | **MISSING DESTINATION EXTRACT** â€” Entity extractor had no destination regex | Added destination extraction regex |
| 15 | Session Memory â€” Redis GET | **MISSING REDIS KEY TYPE** â€” Redis GET returns `{value: null}` not error on miss | Added null-safe JSON.parse wrapper |
| 16 | Section 9.2 (F22) | **SECURITY HOLE** â€” Calendar sync URL had no token verification | Added HMAC token generation + verification Code node |
| 17 | Section 9.3 (F23) | **RESPOND THEN LOOP** â€” After Respond to Webhook, self-webhook loop re-ran respond node | Added source flag to skip Respond on loop iterations |
| 18 | Section 9.1 (F20) | **MISSING BATCH RESET** â€” SplitInBatches with batchSize=1 never reset context between trips | Added context isolation Code node per trip |
| 19 | All Code nodes | **SCOPE ERROR** â€” Several nodes used `$json.field` inside Code nodes | Fixed all Code nodes to use `$input.first().json.field` |
| 20 | Format Itinerary + Build HTML | **MISSING DESTINATION** â€” `extractedEntities` has no `destinations` field but schema uses it | Fixed fallback: `destination: [data.extractedEntities?.destination || 'Unknown']` |
| 21 | Tool 4 (Hotel) | **WRONG ENDPOINT** â€” `nearbysearch` doesn't filter by price reliably for lodging | Changed to `textsearch` with budget-aware query string |
| 22 | Quality Judge â€” Gemini Scorer | **LLM FAILOVER MISSING** â€” Quality Judge only calls Gemini with no fallback | Added `continueOnFail` + Code node that defaults score=8 on API failure |
| 23 | Day 1 Briefing â€” Generate Script | **NULL DAY1 CRASH** â€” If `days` array empty, `day1.activities` throws TypeError | Added full null-guard for all day1 sub-fields |
| 24 | Content Moderation â€” OpenAI | **CONTEXT LOSS** â€” HTTP Request replaces $json with API response, losing message/sessionId/sourceTrigger | Added Restore Context After Moderation code node to merge moderation result with original data |
| 25 | Extract Entities â€” NLP Parser | **SILENT REGEX FAILURE** â€” If all regex fail, null destination passes silently to Supervisor Agent | Added `entityExtractionWarnings` array to flag missing critical entities |
| 26 | Prepare Memory Update | **NULL CRASH** â€” `JSON.stringify(data.itinerary)` crashes when itinerary is null/undefined | Added safeItinerary fallback + blocked/needs_input path guard |
| 27 | Respond to Webhook | **PATH CRASH** â€” `$('Prepare Memory Update').first()` crashes on blocked/budget paths (node never ran) | Replaced with Code node using `$input.first().json` which works on ALL paths |
| 28 | Respond to Webhook | **WRONG emailSent FLAG** â€” Hard-coded `emailSent: true` even when email is null | Changed to `emailSent: !!data.email` |
| 29 | Parse Quality Score | **CONTEXT LOSS** â€” `...data` spread Gemini API response instead of pipeline data, losing itinerary/email/sessionId for ALL downstream | Restore context from `$('Format Itinerary + Build HTML')` |
| 30 | Decode Google TTS MP3 Binary | **CONTEXT LOSS** â€” Google TTS HTTP replaces `$json` with `{audioContent}`, losing itineraryHtml/email | Restore context from `$('Day 1 Briefing')` |
| 31 | ElevenLabs TTS â€” Fallback | **CONTEXT LOSS** â€” ElevenLabs HTTP returns binary only, ALL json fields lost | Added Restore Context node after ElevenLabs |
| 32 | Api2Pdf â€” Generate PDF | **CONTEXT LOSS** â€” Api2Pdf HTTP replaces `$json`, losing itinerary/email for Gmail | Added Restore Context node after Api2Pdf |
| 33 | Download PDF Binary | **CONTEXT LOSS** â€” PDF Download HTTP replaces `$json`, both pdfFile and audioFile binaries lost | Added Restore Context node preserving both binaries |
| 34 | Extract Entities â€” NLP Parser | **BUDGET REGEX CRASH** â€” `matchSlice` uses `budgetRaw.index` which can be undefined on second regex fallback | Added index guard + fallback `k` check on match string |
| 35 | Whisper STT â€” Transcribe | **ERROR OBJECT AS TRANSCRIPT** â€” `continueOnFail` passes `{error: "..."}` not `{text: "..."}`, message becomes empty | Added Normalize Whisper Output node that restores original message on failure |
| 36 | LLM Failover Wrapper | **MISSING CLAUDE FALLBACK + WRONG CREDS API** â€” Only tried GPT-4o, used `$credentials` (wrong in Code nodes) | Added Claude 3.5 Sonnet step + changed to `this.getCredentials()` + added entity context to system prompt |
| 37 | Api2Pdf â€” Generate PDF | **MISSING OPTIONAL CHAINING** â€” `$json.itinerary.destination[0]` crashes if itinerary is null | Changed to `$json.itinerary?.destination?.[0]` |
| 38 | Gmail â€” Send Itinerary Email | **STALE COMMENTS** â€” Attachment comments referenced old `Node 16c/16d` and `Node 17c` names | Updated to descriptive node names |

---

# TABLE OF CONTENTS

1. [System Overview](#1-system-overview)
2. [4-Layer Architecture](#2-4-layer-architecture)
3. [All 30 Features](#3-all-30-features)
4. [Technology Stack](#4-technology-stack)
5. [Supervisor Agent & Tools](#5-supervisor-agent--tools)
6. [Main Workflow â€” Node by Node (FIXED)](#6-main-workflow--node-by-node-fixed)
7. [Delivery Pipeline (FIXED)](#7-delivery-pipeline-fixed)
8. [Agent Tool Code](#8-agent-tool-code)
9. [Standalone Workflows (FIXED)](#9-standalone-workflows-fixed)
10. [Data Schema](#10-data-schema)
11. [Email Structure](#11-email-structure)
12. [Error Handling](#12-error-handling)
13. [API Credentials](#13-api-credentials)
14. [Database Schema](#14-database-schema)
15. [Deployment](#15-deployment)
16. [Phased Rollout & Testing](#16-phased-rollout--testing)

---

# 1. SYSTEM OVERVIEW

## 1.1 What OrchTravelAI Does

OrchTravelAI is a fully automated AI travel planning assistant built on **n8n** (self-hosted). A user types or speaks:

> *"Plan a 5-day trip to Bali for 2 people with a budget of â‚¹80,000. We like adventure and local food."*

The system then:

1. Validates and extracts intent
2. Calls a **Supervisor AI Agent** (Gemini 2.0 Flash) with 10 specialist tools
3. Fetches real data: weather, hotel prices, exchange rates, cultural info, maps
4. Generates a structured day-by-day itinerary
5. Delivers via Email (HTML + PDF + MP3), Google Calendar, and JSON response
6. Monitors active trips every 6 hours and auto-replans if heavy rain is forecast
7. Watches flight prices and alerts when target price is hit

## 1.2 Core Design Principles

| Principle | Implementation |
|---|---|
| **Supervisor Pattern** | One Gemini agent orchestrates 10 specialist tools |
| **Separation of Concerns** | Each feature is a distinct n8n node or sub-workflow |
| **Graceful Degradation** | Every external API call has `continueOnFail: true` + fallback |
| **Stateful Conversations** | Redis stores last 20 turns; PostgreSQL stores full history |
| **Fail-Safe LLM Chain** | Gemini â†’ GPT-4o â†’ Claude 3.5 â†’ GPT-3.5 |
| **Observability** | All agent executions logged to PostgreSQL |

---

# 2. 4-LAYER ARCHITECTURE

```
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘                    LAYER 1 â€” INTERFACE                               â•‘
â•‘  Web Chat UI â”€â”€â”                  â”Œâ”€â”€ Google Cloud TTS (Neural2-J)  â•‘
â•‘  Mobile App â”€â”€â”€â”¼â”€â”€â–º n8n Webhook   â”œâ”€â”€ ElevenLabs (fallback TTS)     â•‘
â•‘  Voice Mic â”€â”€â”€â”€â”˜                  â””â”€â”€ OpenAI Whisper (STT)          â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
                              â”‚
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘                   LAYER 2 â€” ORCHESTRATION                            â•‘
â•‘  Normalize â†’ Moderate â†’ Extract â†’ Budget Gate â†’ Memory â†’ Agent      â•‘
â•‘  â†’ Quality Loop â†’ Delivery (TTS â†’ PDF â†’ Merge â†’ Email â†’ Calendar)   â•‘
â•‘                                                                      â•‘
â•‘  Standalone: [F20] Cron Â· [F22] Calendar Sync Â· [F23] Price Watch   â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
                              â”‚
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘                    LAYER 3 â€” AGENT                                   â•‘
â•‘  SUPERVISOR AGENT (Gemini 2.0 Flash) â€” 10 Specialist Tools           â•‘
â•‘  RAGÂ·WeatherÂ·BudgetÂ·MapsÂ·HotelsÂ·SafetyÂ·RedditÂ·WikiÂ·FXÂ·Flights       â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
                              â”‚
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘                  LAYER 4 â€” DATA & EXTERNAL APIs                      â•‘
â•‘  PostgreSQL+pgvector Â· Redis 7 Â· OpenWeatherMap Â· Google Maps        â•‘
â•‘  SerpApi Â· Gmail Â· Google Calendar Â· Tavily Â· Wikipedia              â•‘
â•‘  ExchangeRate-API Â· Api2Pdf Â· Google Cloud TTS Â· ElevenLabs          â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
```

---

# 3. ALL 30 FEATURES

| ID | Feature Name | Description | Layer | Status |
|---|---|---|---|---|
| F1 | Multi-Agent Architecture | Supervisor + specialist tools via n8n | 2,3 | Core |
| F2 | Voice-Based Travel Assistant | STT (Whisper) + TTS (Google Neural2) | 1 | Core |
| F3 | Budget-First Planning | Strict budget allocation + feasibility check | 3 | Core |
| F4 | Activity-Based Personalization | Interest-driven scheduling from user prefs | 3 | Core |
| F5 | RAG-Enhanced Recommendations | PGVector for destination knowledge retrieval | 3,4 | Core |
| F6 | Google Maps Route Visualization | Day-wise routes + clickable map links | 3,4 | Core |
| F7 | Automated Email Delivery | Full HTML itinerary via Gmail | 3,4 | Core |
| F8 | Google Calendar Integration | Events per activity with reminders | 3,4 | Core |
| F9 | Conversational Memory | Redis (last 20 turns) + PostgreSQL (full) | 2 | Core |
| F10 | Dynamic Replanning | Quality judge loop â€” re-runs if score < 7 | 3 | Core |
| F11 | Multi-City Support | Multiple destinations in one itinerary | 3 | Core |
| F12 | Hotel Recommendations | Budget-aware hotel ranking via Google Places | 3 | Core |
| F13 | Nearby Suggestions | Restaurants, ATMs, pharmacies via Places | 3,4 | Core |
| F14 | Travel Safety Advisories | Safety score + emergency contacts | 3 | Core |
| F15 | Group Travel Support | Per-person cost split + group activities | 2,3 | Core |
| F16 | Offline Export | PDF itinerary attached to email | 2 | Core |
| F17 | Smart Reminders | Calendar reminders (30 min popup + email) | 3 | Core |
| F18 | Scalable n8n Backend | Queue mode, Redis Bull MQ, Docker | 2,4 | Core |
| F19 | Quick Trip Mode | Instant 1â€“3 day plan with minimal input | 2,3 | Core |
| F20 | Auto Replanning (Cron) | Weather-triggered cron replanning every 6h | Scheduled | Advanced |
| F21 | Group Expense Splitter | "Who Owes Whom" settlement table | 3 | Advanced |
| F22 | One-Click Calendar Sync | Full calendar sync on approval button click | Scheduled | Advanced |
| F23 | Flight Price Watch | Background 24h price watcher + email alert | Scheduled | Advanced |
| F24 | Reddit Sentiment Engine | Tavily search for hidden gems vs overrated | 3 | Advanced |
| F25 | Rush-Hour Transit Buffer | Time-specific Distance Matrix + buffer insert | 3 | Advanced |
| F26 | PDF Itinerary Export | Api2Pdf HTMLâ†’PDF + Gmail binary attach | 2 | Advanced |
| F27 | Wikipedia Cultural Guide | Landmark history + etiquette per activity | 3 | Advanced |
| F28 | Purchasing Power Index | Daily cost basket in local currency | 3 | Advanced |
| F29 | Last-Mile Transit | Google Maps transit mode for airportâ†’hotel | 3 | Advanced |
| F30 | Audio Day Briefing (TTS) | 45-sec MP3 Day 1 summary via Google TTS | 1 | Advanced |

---

# 4. TECHNOLOGY STACK

| Component | Technology | Version / Model | Notes |
|---|---|---|---|
| Workflow Engine | n8n self-hosted | v1.x+ | Queue mode + Docker |
| Primary LLM | Google Gemini | gemini-2.0-flash | Supervisor Agent |
| Fallback LLM 1 | OpenAI | GPT-4o | Auto failover |
| Fallback LLM 2 | Anthropic | Claude 3.5 Sonnet | Second fallback |
| Fallback LLM 3 | OpenAI | GPT-3.5-turbo | Last resort |
| Speech-to-Text | OpenAI Whisper | whisper-1 | Voice input |
| TTS Primary | Google Cloud TTS | en-US-Neural2-J | Day 1 MP3 briefing |
| TTS Fallback | ElevenLabs | eleven_multilingual_v2 | Auto fallback |
| Relational DB | PostgreSQL | 16 | Trips, logs, history |
| Vector DB | pgvector extension | â€” | RAG knowledge base |
| Cache / Queue | Redis | 7 | Session memory, Bull MQ |
| Maps | Google Maps Platform | â€” | Directions, Places, Matrix |
| Weather | OpenWeatherMap | â€” | 5-day 3-hour forecast |
| Hotels/Flights | SerpApi | â€” | Google Hotels/Flights engine |
| Email | Gmail API | â€” | OAuth2 via n8n |
| Calendar | Google Calendar API | â€” | OAuth2 via n8n |
| Reddit Search | Tavily Search | â€” | Filtered to reddit.com |
| Cultural Data | Wikipedia REST API | â€” | No auth required |
| Currency | ExchangeRate-API | v6 | 1,500 req/month free |
| PDF | Api2Pdf | v2 | 100 PDFs/month free |
| Containerization | Docker + Compose | â€” | Multi-service stack |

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
  Session Key:  "={{ $json.sessionId }}"
```

## 5.2 Supervisor System Prompt

```
You are OrchTravelAI â€” a supervisor AI agent for a travel planning system.
You coordinate 10 specialist tools to build accurate, personalized itineraries.

MANDATORY EXECUTION ORDER (call tools in this sequence):
1.  ExchangeRate Currency Tool    â€” get rate before all cost calculations
2.  Flight Search Tool            â€” search flights BEFORE budget calc (pass actual cost)
3.  Budget Calculator Tool        â€” allocate budget with actual flight cost deducted
4.  Hotel Search Tool             â€” find hotels within accommodation budget
5.  Weather Forecast Tool         â€” forecast for destination + travel dates
6.  Google Maps Routes Tool       â€” calculate travel time between each activity
7.  Safety Check Tool             â€” get safety score + emergency contacts
8.  Wikipedia Cultural Guide Tool â€” call for EACH major attraction (underscores in name)
9.  Reddit Sentiment Tool         â€” ONLY if user asks for hidden gems / local tips
10. RAG Knowledge Base Tool       â€” destination-specific travel knowledge

FLIGHT-SPECIFIC RULES:
- Always search for flights BEFORE calculating budget. Pass the cheapest
  flight price to Budget Calculator as actualFlightCost.
- If user specified origin city (e.g. "from Mumbai"), use it.
- For round trips, provide both outbound and return dates in a single call.
- For multi-city trips, call Flight Search once per leg.
- Day 1 scheduling: add 2+ hours buffer after flight arrival before first activity.
- Never schedule activities during flight departure/arrival windows.
- If flight arrives after 8 PM: Day 1 = hotel check-in + dinner only.
- If flight arrives after 10 PM: Day 1 = hotel check-in only.
- Include check-in deadline as a time-blocked event on departure day.
- Last day: no activities after (departure time - 3h international, 2h domestic).

STRICT RULES:
- Never invent hotel prices, flight times, or attraction hours
- If any tool fails, note that section as "data unavailable" and continue
- Always return a COMPLETE itinerary JSON â€” never partial
- For groups (groupSize > 1), include expense_split placeholder in output
- For airport arrivals on Day 1, call Maps tool with mode=transit for last-mile
- For each activity, call Maps tool with departure_time for rush-hour detection

OUTPUT FORMAT:
Return ONLY a valid JSON object matching the itinerary schema.
Do not include any explanation text outside the JSON.
```

## 5.3 All 10 Supervisor Tools

### Tool 1 â€” RAG Knowledge Base
```yaml
Type:   toolVectorStore
Store:  PGVector (PostgreSQL + pgvector)
Purpose: Retrieve destination-specific travel tips, seasonal advice,
         visa info, local customs from pre-ingested knowledge base
```

### Tool 2 â€” Weather Forecast
```yaml
Type:   toolHttpRequest
URL:    https://api.openweathermap.org/data/2.5/forecast
Method: GET
Authentication: Predefined Credential Type â†’ openWeatherMapApi
# n8nâ€™s OpenWeatherMap credential auto-injects the appid param.
Params:
  q:      "={{ $fromAI('city', 'Destination city name') }}"
  cnt:    40
  units:  metric
continueOnFail: true
```

### Tool 3 â€” Budget Calculator (toolCode)
*(Full code in Section 8.1)*

### Tool 4 â€” Hotel Search (FIXED: textsearch instead of nearbysearch)
```yaml
Type:   toolHttpRequest
# FIX: nearbysearch 'maxprice' param is unreliable for lodging.
# textsearch with a budget keyword in the query gives better results.
URL:    https://maps.googleapis.com/maps/api/place/textsearch/json
Params:
  query:  "={{ $fromAI('hotelQuery', 'e.g. budget hotels in Seminyak Bali under $50') }}"
  type:   lodging
  key:    "={{ $credentials.googleMapsApiKey }}"
continueOnFail: true
```

### Tool 5 â€” Google Maps Routes
```yaml
Type:   toolHttpRequest
URL:    https://maps.googleapis.com/maps/api/distancematrix/json
Params:
  origins:        "={{ $fromAI('origin', 'Starting location address') }}"
  destinations:   "={{ $fromAI('destination', 'Ending location address') }}"
  departure_time: "={{ $fromAI('departureUnixTime', 'Unix timestamp of departure') }}"
  traffic_model:  best_guess
  key:            "={{ $credentials.googleMapsApiKey }}"
continueOnFail: true
```

### Tool 6 â€” Safety Check (toolCode) âœ… FIX #44
```javascript
// FIX #44 (LOGIC-3): Use $fromAI() to receive destination from Supervisor Agent
const destination = $fromAI('destination', 'Destination city or country name e.g. Bali, Paris, Bangkok') || '';

const safetyDb = {
  'bali':      { score: 8, advisories: ['Visa on arrival', 'Dengue prevention', 'Traffic â€” use Grab'] },
  'paris':     { score: 8, advisories: ['Pickpocket hotspots near Eiffel Tower', 'Emergency: 112'] },
  'bangkok':   { score: 7, advisories: ['Scam awareness in tourist areas', 'Heat advisory May-Jun'] },
  'dubai':     { score: 9, advisories: ['Strict dress code in malls/mosques', 'Alcohol regulations'] },
  'new delhi': { score: 6, advisories: ['Air quality index', 'Book reliable transport', 'Keep passport copy'] },
  'tokyo':     { score: 9, advisories: ['Earthquake awareness', 'Cash preferred outside cities', 'Right-side escalator standing'] },
  'london':    { score: 8, advisories: ['Oyster card for transport', 'Be aware of congestion charge zone'] },
  'default':   { score: 7, advisories: ['Check government travel advisory', 'Buy travel insurance', 'Share itinerary with family'] }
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

### Tool 7 â€” Reddit Sentiment Search (Tavily) âœ… FIX #50 (LOGIC-5)
```yaml
Type:   toolHttpRequest
URL:    https://api.tavily.com/search
Method: POST
Authentication: Generic Credential Type
  Header Auth â†’ X-API-KEY: "={{ $credentials.tavilyApiKey }}"
# FIX #50: API key moved from body to header â€” prevents exposure in execution logs.
Body:
  query:           "={{ $fromAI('searchQuery', 'e.g. hidden gems Bali reddit') }}"
  search_depth:    advanced
  include_domains: ["reddit.com"]
  max_results:     5
continueOnFail: true
# NOTE: Supervisor calls this TWICE â€” once for hidden gems, once for overrated
```

### Tool 8 â€” Wikipedia Cultural Guide
```yaml
Type:   toolHttpRequest
# FIX: URL must use underscores â€” confirmed in tool description
URL:    "=https://en.wikipedia.org/api/rest_v1/page/summary/{{ $fromAI('landmarkWithUnderscores', 'Landmark name with underscores e.g. Eiffel_Tower') }}"
Method: GET
Headers:
  User-Agent: OrchTravelAI/3.2 (contact@example.com)
  Accept:     application/json
continueOnFail: true
# IMPORTANT: Pass landmark names with underscores not spaces
```

### Tool 9 â€” ExchangeRate Currency
```yaml
Type:   toolHttpRequest
# FIX: Key is a path segment, not a query param â€” URL pattern is /v6/KEY/pair/FROM/TO
URL:    "=https://v6.exchangerate-api.com/v6/{{ $credentials.exchangeRateApiKey }}/pair/{{ $fromAI('baseCurrency','Home currency ISO e.g. USD') }}/{{ $fromAI('targetCurrency','Destination currency ISO e.g. IDR') }}"
Method: GET
continueOnFail: true
Returns: "{ result: 'success', conversion_rate: 15500.0, base_code: 'USD', target_code: 'IDR' }"
```

### Tool 10 â€” Flight Search (toolCode) âœ… NEW
```yaml
Type:        toolCode
Name:        Flight Search
Description: |
  Search for flights between cities. Returns top 3 options with prices,
  durations, airlines, layovers, baggage, and booking links.
  Call AFTER ExchangeRate and BEFORE Budget Calculator.
  Pass cheapest result price as actualFlightCost to Budget Calculator.
```
*(Full toolCode implementation in Section 8.6)*

---

# 6. MAIN WORKFLOW â€” NODE BY NODE (FIXED)

## 6.1 Corrected Node Flow (Descriptive Names)

```
[Chat Trigger] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
[Webhook Trigger] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¤
                                                                            â–¼
[Normalize Input] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Has Audio? â€” Voice Check]

[Has Audio? â€” Voice Check]
  TRUE  â”€â”€â–º [Decode Audio Base64] â”€â”€â–º [Whisper STT â€” Transcribe] â”€â”€â–º [Merge Voice + Text Paths]
  FALSE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Merge Voice + Text Paths]

                    â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
                    â•‘  FIX #1: Merge BEFORE Sentiment  â•‘
                    â•‘  Both paths unite first, then     â•‘
                    â•‘  flow through Sentiment Analysis  â•‘
                    â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

[Merge Voice + Text Paths] (chooseBranch) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Sentiment Analysis]
[Sentiment Analysis] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Content Moderation â€” OpenAI]
[Content Moderation â€” OpenAI] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Restore Context After Moderation]
[Restore Context After Moderation] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Is Content Flagged?]
[Is Content Flagged?]
  FLAGGED â”€â”€â–º [Blocked â€” Travel Only Response] â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Route by Source]
  CLEAN  â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Extract Entities â€” NLP Parser]

[Extract Entities â€” NLP Parser] (incl. destination) â”€â”€â”€â”€â–º [Has Valid Budget?]
[Has Valid Budget?] (isNotNull AND > 0)
  NO BUDGET â”€â”€â–º [Ask User for Budget] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Route by Source]
  HAS BUDGET â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Session Memory â€” Redis GET]

[Session Memory â€” Redis GET] â”€â”€â–º [Parse Conversation Memory] â”€â”€â–º [Init Replan Counter]

                    â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
                    â•‘  FIX #3: Replan loop uses n8n    â•‘
                    â•‘  Loop node + replanCount field   â•‘
                    â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

[Init Replan Counter] (Set replanCount=0 if not present) â–º [Supervisor Agent â€” Gemini 2.0]
[Supervisor Agent â€” Gemini 2.0] â”€â”€â–º [LLM Failover Wrapper] â–º [Format Itinerary + Build HTML]
[Format Itinerary + Build HTML] (function declared first) â–º [Quality Judge â€” Gemini Scorer]
[Quality Judge â€” Gemini Scorer] â”€â”€â–º [Parse Quality Score]  â–º [Quality Gate â€” Pass or Replan?]
[Quality Gate â€” Pass or Replan?]
  REPLAN (score<7 AND retries<3) â”€â”€â–º [Replan â€” Add Feedback] â–º [Supervisor Agent â€” Gemini 2.0] *
  PASS   (scoreâ‰¥7 OR retriesâ‰¥3) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º DELIVERY PIPELINE

  * n8n Loop: Connect [Replan â€” Add Feedback] output â†’ [Supervisor Agent] input.
    n8n v1.x supports this loop pattern natively.
    The loop terminates when Quality Gate's PASS condition is met.

â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• DELIVERY PIPELINE â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

[Day 1 Briefing â€” Generate Script] (full null-guards)
[Google Cloud TTS â€” Synthesize MP3] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [TTS Successful?]
[TTS Successful?]
  SUCCESS â”€â”€â–º [Decode Google TTS MP3 Binary + Restore Context] â”€â”€â”€â”€â•—
  FAIL    â”€â”€â–º [ElevenLabs TTS] â–º [Restore Context After ElevenLabs] â”€â•£
                                                                      â–¼
                                                  [Merge TTS Paths] â”€â”€â–º [Api2Pdf â€” Generate PDF]

[Api2Pdf â€” Generate PDF] â–º [Restore Context After Api2Pdf] â”€â–º [PDF Generated Successfully?]
[PDF Generated Successfully?]
  YES â”€â”€â–º [Download PDF] â–º [Restore Context After PDF Download] â”€â”€â”€â”€â•—
  NO  â”€â”€â–º [Set No-PDF Marker] â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â•£
                                                                      â–¼
                                                  [Merge PDF Paths] â”€â”€â–º [Gmail â€” Send Itinerary Email]

[Gmail â€” Send Itinerary Email] (binary expressions fixed) â–º [Calendar Sync â€” Sub-Workflow]
[Calendar Sync â€” Sub-Workflow] (non-blocking) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º [Prepare Memory Update]
[Prepare Memory Update] --> [Gate: Skip Memory]
[Gate: Skip Memory]
  WRITE --> [Session Memory - Redis SET] --> [Save Trip - PostgreSQL] --> [Route by Source]
  SKIP  --> [Route by Source]
[Route by Source - Chat vs Webhook]
  chat    --> [Format Chat Response] --> END
  webhook --> [Build Webhook Response] --> [Respond to Webhook]
```

---

## 6.2 Node Specifications (Complete & Fixed)

### Chat Trigger
```yaml
Type:   @n8n/n8n-nodes-langchain.chatTrigger
Config:
  allowedOrigins: "*"
Output: { chatInput: string, sessionId: string }
â†’ Connect to: Normalize Input
```

### Webhook Trigger
```yaml
Type:          n8n-nodes-base.webhook
Path:          /travel-assistant
Method:        POST
Response Mode: responseNode   # REQUIRED for Respond to Webhook node
Expected Body:
  message:           "Plan a 5-day trip to Bali for 2, budget â‚¹80000"
  sessionId:         "user-abc-123"
  email:             "user@example.com"
  audioBase64:       null
  targetFlightPrice: null
â†’ Connect to: Normalize Input
```

### Normalize Input (Code Node)
```javascript
// FIX: Unified input shape from both Chat Trigger and Webhook
// All subsequent nodes use these consistent field names
const data = $input.first().json;

return [{
  json: {
    message:           data.chatInput          || data.message        || '',
    sessionId:         data.sessionId                                 || `session_${Date.now()}`,
    email:             data.email                                     || null,
    audioBase64:       data.audioBase64                               || null,
    targetFlightPrice: data.targetFlightPrice                         || null,
    originCity:        data.originCity                                || null,
    cabinClass:        data.cabinClass                                || 'economy',
    maxStops:          data.maxStops                                  ?? null,
    returnDate:        data.returnDate                                || null,
    sourceTrigger:     (data.chatInput !== undefined) ? 'chat' : 'webhook',
    replanCount:       0,
    createdAt:         new Date().toISOString()   // pipeline timing for debugging
  }
}];
```
â†’ Connect to: Has Audio? â€” Voice Check

### Has Audio? â€” Voice Check (IF Node)
```yaml
Type: n8n-nodes-base.if
Condition:
  Left:      "={{ $json.audioBase64 }}"
  Operation: isNotEmpty
TRUE  â†’ Decode Audio Base64
FALSE â†’ Merge Voice + Text Paths [Input 2]
```

### Decode Audio Base64 (Code Node)
```javascript
const data = $input.first().json;
const base64String = data.audioBase64 || '';
const cleanBase64 = base64String.includes(',')
  ? base64String.split(',')[1]
  : base64String;

const buffer = Buffer.from(cleanBase64, 'base64');
const binaryData = await this.helpers.prepareBinaryData(
  buffer, 'recording.webm', 'audio/webm'
);

return [{ json: { ...data }, binary: { audio: binaryData } }];
```
â†’ Connect to: Whisper STT â€” Transcribe

### Whisper STT â€” Transcribe (HTTP Request)
```yaml
Type:    n8n-nodes-base.httpRequest
URL:     https://api.openai.com/v1/audio/transcriptions
Method:  POST
Authentication: Generic Credential Type
  Header Auth â†’ Authorization: "=Bearer {{ $credentials.openAiApiKey }}"
Body:    multipart-form-data
  file:            "={{ $binary.audio }}"   # parameterType: formBinaryData
  model:           whisper-1
  response_format: json
continueOnFail: true
Timeout: 30000
```

### Normalize Whisper Output (Code Node) âœ… NEW FIX #35
```javascript
// FIX #35: When Whisper fails (rate limit, bad audio, timeout), continueOnFail
// passes {error: "..."} instead of {text: "..."}. This causes message to be empty
// throughout the entire pipeline. Guard against it.
const data = $input.first().json;

if (data.error || !data.text) {
  // Whisper failed â€” fall back to original message from pipeline
  const original = $('Normalize Input').first().json;
  return [{ json: { ...original, whisperError: data.error || 'No transcription returned' } }];
}

// Whisper succeeded â€” merge transcript with pipeline data
const original = $('Normalize Input').first().json;
return [{ json: { ...original, message: data.text, whisperSuccess: true } }];
```
â†’ Connect to: Merge Voice + Text Paths [Input 1]

### Merge Voice + Text Paths (Merge Node) âœ… FIXED
```yaml
Type:   n8n-nodes-base.merge
Mode:   chooseBranch
# FIX: chooseBranch passes through whichever input has data.
# This correctly handles the conditional â€” only one branch fires at a time.
# Input 1: from Whisper STT (voice path â€” has $json.text from Whisper)
# Input 2: from Has Audio? FALSE (text path â€” has $json.message)
â†’ Connect to: Sentiment Analysis
```

### Sentiment Analysis (Code Node) âœ… FIXED
```javascript
// FIX: Now a single node receiving merged output from Merge Voice + Text Paths
// Normalizes 'message' from either STT transcript or direct text
const data = $input.first().json;

// After Whisper STT, transcription is in data.text
// On text path it's in data.message
const text = data.text || data.message || '';

const frustrated = ['frustrated','annoyed','angry','useless','broken','terrible','hate','awful'];
const positive   = ['great','love','perfect','awesome','excellent','wonderful','thank'];

const textLow = text.toLowerCase();
const fScore  = frustrated.filter(w => textLow.includes(w)).length;
const pScore  = positive.filter(w => textLow.includes(w)).length;

const sentiment =
  fScore >= 2 ? 'frustrated' :
  fScore === 1 ? 'slightly_negative' :
  pScore >= 1  ? 'positive' : 'neutral';

return [{
  json: {
    ...data,
    message:          text,   // always 'message' from here forward
    sentiment,
    frustrationScore: fScore,
    requiresEmpathy:  fScore >= 2
  }
}];
```
â†’ Connect to: Content Moderation â€” OpenAI

### Content Moderation â€” OpenAI (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://api.openai.com/v1/moderations
Method: POST
Authentication: Generic Credential Type
  Header Auth â†’ Authorization: "=Bearer {{ $credentials.openAiApiKey }}"
Body (JSON):
  input: "={{ $json.message }}"
continueOnFail: true   # if API is down, treat message as clean
Timeout: 10000
â†’ Connect to: Restore Context After Moderation
```

### Restore Context After Moderation (Code Node) âœ… NEW FIX
```javascript
// FIX: Content Moderation HTTP replaces the entire $json with the API response.
// We need to restore the original workflow data and attach the moderation result.
const modResult = $input.first().json;
const original  = $('Sentiment Analysis').first().json;

return [{
  json: {
    ...original,
    moderationResult: modResult.results || [],
    moderationFlagged: modResult.results?.[0]?.flagged || false
  }
}];
```
â†’ Connect to: Is Content Flagged?

### Is Content Flagged? (IF Node)
```yaml
Type: n8n-nodes-base.if
# FIX: Now reads from restored context, not raw HTTP response
Condition:
  Left:      "={{ $json.moderationFlagged }}"
  Operation: equal
  Right:     true

TRUE  â†’ Blocked â€” Travel Only Response â†’ Route by Source
FALSE â†’ Extract Entities â€” NLP Parser
```

### Extract Entities â€” NLP Parser (Code Node) âœ… FIXED
```javascript
// FIX: Added destination extraction regex (was missing in v3.1)
const data = $input.first().json;
const text = data.message || '';

// ── Destination ─────────────────────────────────────────────────────────────
// Matches: "trip to Bali", "visiting Paris", "going to New York", "travel to Thailand"
const destRaw = text.match(
  /(?:trip\s+to|visit(?:ing)?|going\s+to|travel(?:ling)?\s+to|fly(?:ing)?\s+to|in)\s+([A-Z][a-zA-Z\s]{2,30}?)(?:\s+for|\s+with|\s*,|\s*\.|\s*$)/i
);
const destination = destRaw ? destRaw[1].trim() : null;

// ── Origin City (Flight) ─────────────────────────────────────────────
// Matches: "from Mumbai", "departing Delhi", "leaving New York", "flying from London"
const originRaw = text.match(
  /(?:from|departing|leaving|flying\s+from)\s+([A-Z][a-zA-Z\s]{2,30}?)(?:\s+to|\s+for|\s*,|\s*\.|\s*$)/i
);
const originCity = data.originCity || (originRaw ? originRaw[1].trim() : null);

// ── Cabin Class ────────────────────────────────────────────────────
let cabinClass = data.cabinClass || 'economy';
if (/business\s*class|\bbusiness\b/i.test(text)) cabinClass = 'business';
else if (/first\s*class/i.test(text)) cabinClass = 'first';
else if (/premium\s*econ/i.test(text)) cabinClass = 'premium_economy';

// ── Max Stops ──────────────────────────────────────────────────────
const maxStops = data.maxStops ?? (/\b(direct|non.?stop|nonstop)\b/i.test(text) ? 0 : null);

// ── Budget ────────────────────────────────────────────────────────
const budgetRaw = text.match(
  /(?:budget\s+(?:of\s+)?)?(?:[\$â‚¹â‚¬Â£]|Rs\.?\s*|INR\s*|USD\s*|EUR\s*|GBP\s*)(\d[\d,]*)(?:\s*k\b)?/i
) || text.match(/(?:budget\s+(?:of\s+)?)(\d[\d,]*)(?:\s*k\b)?/i);

let budget = null;
if (budgetRaw) {
  budget = parseInt(budgetRaw[1].replace(/,/g, ''), 10);
  if (budgetRaw.index !== undefined) {
    const matchSlice = text.slice(budgetRaw.index, budgetRaw.index + budgetRaw[0].length + 3);
    if (/\dk\b/i.test(matchSlice)) budget *= 1000;
  } else if (/k\b/i.test(budgetRaw[0])) {
    budget *= 1000;
  }
}

// ── Days / Nights ──────────────────────────────────────────────────
const daysRaw = text.match(/(\d+)\s*[-\s]?\s*(day|night|week)/i);
let days = null;
if (daysRaw) {
  days = daysRaw[2].toLowerCase() === 'week'
    ? parseInt(daysRaw[1]) * 7
    : parseInt(daysRaw[1]);
}

// ── Group Size ────────────────────────────────────────────────────
const groupRaw = text.match(/(\d+)\s*(people|person|pax|of us|adults?|friends?|travell?ers?)/i);
const groupSize = groupRaw ? parseInt(groupRaw[1]) : 1;

// ── Travel Style ──────────────────────────────────────────────────
const styles = {
  luxury:    /luxury|5.star|premium|high.end|lavish/i,
  budget:    /budget|cheap|backpack|hostel|low.cost|economical/i,
  adventure: /adventure|trek|hike|camping|outdoor|extreme|sport/i,
  cultural:  /culture|history|heritage|museum|temple|art/i,
  family:    /family|kids?|children|toddler|child/i,
  romantic:  /romantic|honeymoon|couple|anniversary/i
};
let travelStyle = 'standard';
for (const [style, pat] of Object.entries(styles)) {
  if (pat.test(text)) { travelStyle = style; break; }
}

// ── Currency detection ──────────────────────────────────────────
let homeCurrency = 'USD';
if (/â‚¹|INR|Rs\.?/i.test(text)) homeCurrency = 'INR';
else if (/â‚¬|EUR/i.test(text))   homeCurrency = 'EUR';
else if (/Â£|GBP/i.test(text))   homeCurrency = 'GBP';

// ── Feature Intent Flags ─────────────────────────────────────────────────
const priceWatchIntent = /price\s*(alert|watch|drop|notify)|watch.*flight|notify.*cheap/i.test(text);
const isQuickTrip      = (days !== null && days <= 3) || /quick|weekend|short.trip/i.test(text);
const wantsHiddenGems  = /hidden gem|local tip|avoid tourist|off.beaten|locals? recommend|underrated/i.test(text);

return [{
  json: {
    ...data,
    extractedEntities: {
      destination,
      budget,
      days,
      groupSize,
      travelStyle,
      homeCurrency,
      originCity,
      cabinClass,
      maxStops,
      priceWatchIntent,
      isQuickTrip,
      wantsHiddenGems,
      requiresExpenseSplit: groupSize > 1
    },
    // FIX: Flag when critical entities are missing so downstream nodes can handle gracefully
    entityExtractionWarnings: [
      !destination ? 'âš ï¸  Could not extract destination from message' : null,
      !budget      ? 'âš ï¸  Could not extract budget from message'      : null,
      !days        ? 'âš ï¸  Could not extract trip duration from message' : null,
      !originCity  ? 'âš ï¸  Could not extract origin city â€” Supervisor will infer from message' : null
    ].filter(Boolean)
  }
}];
```
â†’ Connect to: Has Valid Budget?

### Has Valid Budget? (IF Node) âœ… FIXED
```yaml
Type: n8n-nodes-base.if
# FIX: isNotEmpty doesn't catch null. Use isNotNull + largerThan.
Mode: ALL conditions must pass (AND)
Conditions:
  1. Left: "={{ $json.extractedEntities.budget }}"   Op: isNotNull
  2. Left: "={{ $json.extractedEntities.budget }}"   Op: largerThan   Right: 0

TRUE  â†’ Session Memory â€” Redis GET (has valid budget)
FALSE â†’ Ask User for Budget
```

### Session Memory â€” Redis GET âœ… FIXED
```yaml
Type:      n8n-nodes-base.redis
Operation: get
Key:       "=travel:session:{{ $json.sessionId }}"
continueOnFail: true
â†’ Connect to: Parse Conversation Memory (Code Node)
```


**Blocked — Travel Only Response (Code):**
```javascript
const data = $input.first().json;
return [{
  json: {
    ...data,   // FIX: preserve sourceTrigger for Route by Source routing
    status: 'blocked',
    response: "I can only help with travel planning. Please rephrase your request."
  }
}];
```
→ Connect to: Route by Source — Chat vs Webhook (**BYPASSES entire delivery pipeline**)

**Ask User for Budget (Code Node → Route by Source):**
```javascript
const data = $input.first().json;
return [{
  json: {
    ...data,  // FIX: preserve sourceTrigger for Route by Source
    status: 'needs_input',
    response: "I'd love to plan your trip! What's your total budget? " +
              "Examples: '$2,000', '₹80,000', '€1,500'.",
    awaitingBudget: true
  }
}];
```
→ Connect to: Route by Source — Chat vs Webhook (**BYPASSES entire delivery pipeline**)

**Parse Conversation Memory (Code Node) — null-safe:**
```javascript
// FIX: Redis GET returns {value: null} not an error when key doesn't exist.
// Always wrap JSON.parse in try-catch.
const data = $input.first().json;

let previousMessages = [];
try {
  if (data.value) {
    previousMessages = JSON.parse(data.value);
  }
} catch (e) {
  previousMessages = [];
}

return [{
  json: {
    ...data,
    previousMessages,
    existingMemoryRaw: data.value || '[]'
  }
}];
```
→ Connect to: Init Replan Counter

**Init Replan Counter (Set Node):**
```yaml
# FIX: Ensure replanCount exists before the quality loop starts.
# Normalize Input already sets replanCount=0 but this guards against any reset.
Type: n8n-nodes-base.set
Mode: Keep All Fields + Override
Fields:
  replanCount: "={{ $json.replanCount ?? 0 }}"
→ Connect to: Supervisor Agent — Gemini 2.0
```

### Supervisor Agent — Gemini 2.0 ✅
```yaml
Type:           @n8n/n8n-nodes-langchain.agent
LLM:            lmChatGoogleGemini
  Model:        gemini-2.0-flash
  Temperature:  0.3
  Max Tokens:   8192
Memory:         Window Buffer Memory
  Window Size:  20
  Session Key:  "={{ $json.sessionId }}"
Tools:          All 10 tools (Section 5.3)
Max Iterations: 25
System Prompt:  (Section 5.2)
continueOnFail: true   # required for LLM failover
→ Connect to: LLM Failover Wrapper
```

**LLM Failover Wrapper (Code Node) ✅ FIXED:**
```javascript
// FIX #36: Full failover chain Gemini → GPT-4o → Claude 3.5 → safe error
// FIX: Use this.getCredentials() instead of $credentials (correct n8n Code node API)
const data = $input.first().json;

// If agent succeeded, pass through
if (data.output && !data.error) {
  return [{ json: { ...data, llmSource: 'gemini' } }];
}

// === FAILOVER 1: GPT-4o ===
let fallbackOutput = null;
let source = 'all_failed';
try {
  const openAiCreds = await this.getCredentials('openAiApi');
  const resp = await this.helpers.request({
    method: 'POST',
    url: 'https://api.openai.com/v1/chat/completions',
    headers: { 'Authorization': `Bearer ${openAiCreds.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: `You are a travel planning assistant. Return ONLY valid JSON matching the itinerary schema. Context: destination=${data.extractedEntities?.destination || 'unknown'}, budget=${data.extractedEntities?.budget || 0}, days=${data.extractedEntities?.days || 5}, groupSize=${data.extractedEntities?.groupSize || 1}, style=${data.extractedEntities?.travelStyle || 'standard'}` },
        { role: 'user',   content: data.message || '' }
      ],
      max_tokens: 4096,
      temperature: 0.3
    }),
    json: true
  });
  fallbackOutput = resp.choices?.[0]?.message?.content || null;
  if (fallbackOutput) source = 'gpt4o_fallback';
} catch (e) { /* GPT-4o also failed */ }

// === FAILOVER 2: Claude 3.5 Sonnet ===
if (!fallbackOutput) {
  try {
    const claudeCreds = await this.getCredentials('anthropicApi');
    const resp = await this.helpers.request({
      method: 'POST',
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'x-api-key': claudeCreds.apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        messages: [
          { role: 'user', content: `Plan a travel itinerary. Return ONLY valid JSON. ${data.message || ''}` }
        ]
      }),
      json: true
    });
    fallbackOutput = resp.content?.[0]?.text || null;
    if (fallbackOutput) source = 'claude_fallback';
  } catch (e) { /* Claude also failed */ }
}

if (!fallbackOutput) {
  fallbackOutput = JSON.stringify({
    destination: [data.extractedEntities?.destination || 'Unknown'],
    days: [],
    parseError: true,
    errorMessage: 'AI service temporarily unavailable. Please try again.',
    tripId: `trip_${Date.now()}`,
    totalBudget: data.extractedEntities?.budget || 0,
    currency: data.extractedEntities?.homeCurrency || 'USD'
  });
}

return [{ json: { ...data, output: fallbackOutput, llmSource: source } }];
```
→ Connect to: Format Itinerary + Build HTML

> ⚠️ **DEBUG CHECK (Step 5):** Always inspect `$json.llmSource` after this node.
> - `'gemini'` = primary LLM worked
> - `'gpt4o_fallback'` = Gemini failed, GPT-4o responded
> - If output contains `parseError: true` = ALL LLMs failed, using safe error object

### Format Itinerary + Build HTML (Code Node) ✅ FIXED
```javascript
// FIX #4: buildItineraryHtml declared BEFORE it is called (no hoisting reliance)
// FIX #20: destination fallback uses extractedEntities correctly

// ——— HTML Builder (DECLARED FIRST) —————————————————————
function buildItineraryHtml(itin) {
  const d    = (itin.destination || ['Unknown']).join(', ');
  const curr = itin.currency || '';

  let h = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${d} Itinerary</title>
<style>
  body    { font-family:'Segoe UI',Arial,sans-serif; max-width:800px; margin:auto; padding:24px; color:#2d3748; }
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
  .btn    { display:inline-block; background:#48bb78; color:white; padding:14px 28px;
            border-radius:8px; text-decoration:none; font-size:15px; margin:20px 0; }
  .footer { color:#a0aec0; font-size:12px; text-align:center; margin-top:32px;
            border-top:1px solid #e2e8f0; padding-top:16px; }
</style></head><body>

<h1>✈️ ${d} Travel Itinerary</h1>
<p>
  <strong>Dates:</strong> ${itin.startDate||'TBD'} → ${itin.endDate||'TBD'} &nbsp;|&nbsp;
  <strong>Duration:</strong> ${itin.days ? itin.days.length : 0} days &nbsp;|&nbsp;
  <strong>Group:</strong> ${itin.groupSize||1} &nbsp;|&nbsp;
  <strong>Style:</strong> ${itin.travelStyle||'Standard'}
</p>
<p><strong>Total Budget:</strong> ${curr} ${(itin.totalBudget||0).toLocaleString()}</p>`;

  // Budget Summary
  if (itin.budgetSummary?.breakdown) {
    h += `<h2>💰 Budget Breakdown</h2><table>
<tr><th>Category</th><th>Allocated</th><th>Per Day</th><th>Per Person/Day</th></tr>`;
    for (const [cat, vals] of Object.entries(itin.budgetSummary.breakdown)) {
      h += `<tr><td>${cat}</td>
            <td>${curr} ${(vals.total||0).toLocaleString()}</td>
            <td>${curr} ${(vals.perDay||0).toLocaleString()}</td>
            <td>${curr} ${(vals.perPersonPerDay||0).toLocaleString()}</td></tr>`;
    }
    h += `</table>`;
    if (itin.budgetSummary.alert) {
      h += `<div class="tip">⚠️ ${itin.budgetSummary.alert}</div>`;
    }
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
  for (const day of (itin.days || [])) {
    const acts = Array.isArray(day.activities) ? day.activities : [];
    h += `<h2>Day ${day.dayNumber||'?'} — ${day.date||''}</h2>
<p><em>${day.theme||''}</em></p>`;

    if (day.weather) {
      h += `<p>🌤️ <strong>Weather:</strong> ${day.weather.condition||''}, ${day.weather.tempC||'?'}°C
             ${day.weather.rain ? '— ☔ <em>Rain expected — carry umbrella</em>' : ''}</p>`;
    }

    if (day.lastMileTransit) {
      const t = day.lastMileTransit;
      h += `<div class="transit">🚇 <strong>Airport Transfer:</strong><br>
            ${(t.displayText||'').replace(/\n/g,'<br>')}<br>
            ⏱️ ${t.totalDuration||''} &nbsp;
            <a href="${t.googleMapsLink||'#'}">View on Google Maps</a></div>`;
    }

    for (const act of acts) {
      const fmt = (dt) => {
        try { return new Date(dt).toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'}); }
        catch { return ''; }
      };
      const start = act.startTime ? fmt(act.startTime) : '';
      const end   = act.endTime   ? fmt(act.endTime)   : '';
      h += `<div class="card">
<h3>${act.name||'Activity'} <small style="color:#718096">${start}–${end}</small></h3>`;
      if (act.address)                   h += `<p>📍 ${act.address} ${act.googleMapsLink ? `<a href="${act.googleMapsLink}">[Map]</a>` : ''}</p>`;
      if (act.cost)                      h += `<p>💰 ${curr} ${act.cost}</p>`;
      if (act.localGuide?.summary)       h += `<p style="color:#4a5568;font-size:14px">📖 ${act.localGuide.summary}</p>`;
      if (act.localGuide?.culturalTip)   h += `<div class="tip">${act.localGuide.culturalTip}</div>`;
      if (act.transitToNext?.needsBuffer) {
        h += `<p style="color:#975a16">🚗 Rush-hour to next: ${act.transitToNext.travelMinutes} min — ${act.transitToNext.transitBuffer?.note||''}</p>`;
      }
      h += `</div>`;
    }

    for (const m of (Array.isArray(day.meals) ? day.meals : [])) {
      h += `<p>🍽️ <strong>${m.type||'Meal'}:</strong> ${m.restaurant||''} — ${curr} ${m.estimatedCost||''}</p>`;
    }

    if (day.hotel) {
      h += `<div class="hotel">🏨 <strong>${day.hotel.name||''}</strong><br>
            📍 ${day.hotel.address||''}<br>
            ⭐ ${day.hotel.rating||''} &nbsp;|&nbsp; ${curr} ${day.hotel.pricePerNight||''}/night<br>
            ${day.hotel.bookingLink ? `<a href="${day.hotel.bookingLink}">Book Now</a>` : ''}</div>`;
    }
  }

  // Local Insights
  if (itin.localInsights) {
    const li = itin.localInsights;
    h += `<h2>📍 Local Insights (via Reddit)</h2>`;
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
    for (const r of (sl.settlementTable||[])) {
      h += `<tr><td>${r.person}</td><td>${curr} ${r.paid}</td>
            <td>${r.owes>0?curr+' '+r.owes:'—'}</td>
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
  h += `<center>
<a class="btn" href="https://YOUR_N8N_DOMAIN/webhook/calendar-sync?tripId=${itin.tripId}&email=${itin.userEmail||''}&token=${itin.calendarSyncToken||''}">
  ✅ Sync All Events to Google Calendar
</a></center>`;

  h += `<div class="footer">Generated by OrchTravelAI v3.2 | Confidence: ${itin.confidenceScore}% | ${new Date().toLocaleDateString()}</div>
</body></html>`;

  return h;
}

// ——— Main Logic (AFTER function declaration) ———————————————
const data = $input.first().json;
const rawOutput = data.output || '';

let itinerary = null;

try { itinerary = JSON.parse(rawOutput); } catch { /* fall through */ }

if (!itinerary) {
  const match = rawOutput.match(/\{[\s\S]*\}/);
  if (match) { try { itinerary = JSON.parse(match[0]); } catch { /* fall through */ } }
}

if (!itinerary) {
  itinerary = {
    // FIX #20: Use extractedEntities.destination, not a missing 'destinations' field
    destination: [data.extractedEntities?.destination || 'Unknown'],
    days: [],
    parseError: true,
    rawOutput: rawOutput.slice(0, 300)
  };
}

// Normalize required fields
itinerary.tripId          = itinerary.tripId || `trip_${Date.now()}_${Math.random().toString(36).slice(2,7)}`;
itinerary.userEmail       = data.email || null;
itinerary.generatedAt     = new Date().toISOString();
itinerary.days            = Array.isArray(itinerary.days) ? itinerary.days : [];
itinerary.destination     = Array.isArray(itinerary.destination) ? itinerary.destination : [itinerary.destination || 'Unknown'];
itinerary.confidenceScore = itinerary.confidenceScore || 70;

// Generate HMAC token for calendar sync
const crypto = require('crypto');
const secret = process.env.CALENDAR_SYNC_SECRET || 'orchtravelai-default-secret-change-me';
const tokenBase = `${itinerary.tripId}:${itinerary.userEmail || ''}`;
itinerary.calendarSyncToken = crypto.createHmac('sha256', secret).update(tokenBase).digest('hex').slice(0, 32);

const itineraryHtml = buildItineraryHtml(itinerary);

return [{
  json: {
    ...data,
    itinerary,
    itineraryHtml,
    tripId:          itinerary.tripId,
    confidenceScore: itinerary.confidenceScore
  }
}];
```
→ Connect to: Quality Judge — Gemini Scorer

### Quality Judge — Gemini Scorer (HTTP Request) ✅ FIXED
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    "=https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={{ $credentials.googleGeminiApiKey }}"
Method: POST
Body (JSON — use Expression mode for the entire body field):
  # FIX #5: Use a string expression for the text field, not inline JS inside JSON literal.
  contents:
    - parts:
        - text: "=Review this travel itinerary. Score 1-10 checking: (1) all days have 2+ activities, (2) total estimated cost within budget of {{ $json.itinerary.totalBudget }}, (3) hotel present on each day, (4) startTime/endTime exist on activities. Reply ONLY as JSON: {\"score\": 8, \"issues\": []}. Itinerary: {{ JSON.stringify($json.itinerary).slice(0, 2000) }}"
  generationConfig:
    temperature:      0.1
    maxOutputTokens:  200
continueOnFail: true   # FIX #22: if judge fails, default to passing score
Timeout: 15000
→ Connect to: Parse Quality Score
```

**Parse Quality Score (Code Node) ✅ FIXED (CONTEXT RESTORE):**
```javascript
// FIX: Quality Judge HTTP replaces $json with Gemini API response.
// We must restore the original pipeline data from Format Itinerary node.
const geminiResponse = $input.first().json;
const original = $('Format Itinerary + Build HTML').first().json;

let score  = 8;  // safe default — pass if judge is unavailable
let issues = [];

try {
  const text = geminiResponse.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = text.match(/\{[\s\S]*\}/);
  if (match) {
    const parsed = JSON.parse(match[0]);
    score  = Number(parsed.score)  || 8;
    issues = parsed.issues || [];
  }
} catch { /* use defaults — API down or bad response */ }

return [{
  json: {
    ...original,   // CRITICAL: restore itinerary, email, sessionId, etc.
    qualityScore:  score,
    qualityIssues: issues,
    replanCount:   original.replanCount || 0
  }
}];
```

→ Connect to: Quality Gate — Pass or Replan?

### Quality Gate — Pass or Replan? (IF Node) ✅ FIXED
```yaml
Type: n8n-nodes-base.if
# FIX #6: Logic clarification:
#   TRUE path  = needs replanning (score low AND retries remain)
#   FALSE path = proceed to delivery (score ok OR exhausted retries)
Mode: ALL
Conditions:
  1. Left: "={{ $json.qualityScore }}"   Op: smallerThan   Right: 7
  2. Left: "={{ $json.replanCount }}"    Op: smallerThan   Right: 3

TRUE  → Replan — Add Feedback → Supervisor Agent — Gemini 2.0 (loop back)
FALSE → Day 1 Briefing — Generate Script (delivery pipeline)
```

**Replan — Add Feedback (Code Node):**
```javascript
// FIX: Preserves ALL fields, increments counter, augments message
const data = $input.first().json;
const newCount = (data.replanCount || 0) + 1;

return [{
  json: {
    ...data,
    replanCount: newCount,
    message: data.message +
      ` [REPLAN ${newCount}/2: Quality score was ${data.qualityScore}/10. ` +
      `Issues: ${(data.qualityIssues||[]).join('; ')}. Please fix these issues.]`
  }
}];
// → Connect back to Supervisor Agent — Gemini 2.0
// In n8n canvas: drag connection arrow from this node's output → Supervisor Agent input
// n8n v1.x supports this loop pattern natively
```

---

# 7. DELIVERY PIPELINE (FIXED)

### Day 1 Briefing — Generate Script (Code Node) ✅ FIXED
```javascript
// FIX #23: Full null-guards for all day1 sub-fields (acts, meals, hotel, weather)
const data = $input.first().json;
const itin = data.itinerary || {};
const days = Array.isArray(itin.days) ? itin.days : [];
const day1 = days.length > 0 ? days[0] : null;

const dest = Array.isArray(itin.destination) ? itin.destination[0] : (itin.destination || 'your destination');

if (!day1) {
  return [{ json: { ...data, day1BriefingScript: `Your trip to ${dest} is ready! Check your email for the full itinerary.` } }];
}

const weather  = day1.weather   || {};
const acts     = Array.isArray(day1.activities) ? day1.activities : [];
const meals    = Array.isArray(day1.meals)      ? day1.meals      : [];
const hotel    = day1.hotel     || null;
const curr     = itin.currency  || '';

const lunch = meals.find(m => (m.type || '').toLowerCase() === 'lunch') || null;

function fmtTime(dt) {
  if (!dt) return null;
  try { return new Date(dt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }); }
  catch { return null; }
}

const h = new Date().getHours();
const tod = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

const parts = [
  `Good ${tod}! Here's your Day 1 briefing for ${dest}.`,
  weather.condition  ? `Today's weather is ${weather.condition}, ${weather.tempC !== undefined ? weather.tempC + ' degrees' : 'comfortable'}.` : null,
  weather.rain       ? 'Remember to carry an umbrella today.'                                                                                    : null,
  acts[0]?.name      ? `Your first activity is ${acts[0].name}${fmtTime(acts[0].startTime) ? ' at ' + fmtTime(acts[0].startTime) : ''}.`        : null,
  lunch?.restaurant  ? `For lunch, we recommend ${lunch.restaurant}.`                                                                            : null,
  hotel?.name        ? `Tonight you are staying at ${hotel.name}. Check-in starts at 3 PM.`                                                     : null,
  day1.dailyCost     ? `Estimated spend today: ${curr} ${day1.dailyCost}.`                                                                       : null,
  'Have a wonderful trip!'
].filter(Boolean);

return [{ json: { ...data, day1BriefingScript: parts.join(' ') } }];
```
→ Connect to: Google Cloud TTS — Synthesize MP3

### Google Cloud TTS — Synthesize MP3 (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    "=https://texttospeech.googleapis.com/v1/text:synthesize?key={{ $credentials.googleCloudApiKey }}"
Method: POST
Headers:
  Content-Type: application/json
Body (JSON):
  input:
    text: "={{ $json.day1BriefingScript }}"
  voice:
    languageCode: en-US
    name:         en-US-Neural2-J
    ssmlGender:   MALE
  audioConfig:
    audioEncoding: MP3
    speakingRate:  0.9
    pitch:         0.0
continueOnFail: true
Timeout: 15000
→ Connect to: TTS Successful?
```

### TTS Successful? (IF Node)
```yaml
Type: n8n-nodes-base.if
Condition:
  Left:      "={{ $json.audioContent }}"
  Operation: isNotEmpty
TRUE  → Decode Google TTS MP3 Binary
FALSE → ElevenLabs TTS — Fallback
```

### Decode Google TTS MP3 Binary (Code Node) ✅ FIXED (CONTEXT RESTORE)
```javascript
// FIX #30: Google TTS HTTP replaces $json with {audioContent: "..."}.
// We must restore the pipeline data from Day 1 Briefing node.
const ttsResponse = $input.first().json;
const original = $('Day 1 Briefing — Generate Script').first().json;

const buf  = Buffer.from(ttsResponse.audioContent, 'base64');
const bin  = await this.helpers.prepareBinaryData(buf, 'Day1_Briefing.mp3', 'audio/mpeg');
return [{ json: { ...original, ttsSource: 'google', ttsSuccess: true }, binary: { audioFile: bin } }];
```
→ Connect to: **Merge TTS Paths [Input 1]**

### ElevenLabs TTS — Fallback (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    "=https://api.elevenlabs.io/v1/text-to-speech/{{ $env.ELEVENLABS_VOICE_ID }}/stream"
Method: POST
Headers:
  xi-api-key:   "={{ $credentials.elevenLabsApiKey }}"
  Content-Type: application/json
  Accept:       audio/mpeg
Body (JSON):
  text:      "={{ $('Day 1 Briefing — Generate Script').first().json.day1BriefingScript }}"
  model_id:  eleven_multilingual_v2
  voice_settings:
    stability:        0.5
    similarity_boost: 0.75
Response Format: File (binary)
Output Binary Property: audioFile
continueOnFail: true
→ Connect to: Restore Context After ElevenLabs
```

### Restore Context After ElevenLabs (Code Node) ✅ NEW FIX #31
```javascript
// FIX #31: ElevenLabs HTTP returns binary audio only.
// Restore pipeline data from Day 1 Briefing so itineraryHtml/email survive.
const original = $('Day 1 Briefing — Generate Script').first().json;
const hasBinary = !!$input.first().binary?.audioFile;

return [{
  json: { ...original, ttsSource: 'elevenlabs', ttsSuccess: hasBinary },
  binary: hasBinary ? { audioFile: $input.first().binary.audioFile } : {}
}];
```
→ Connect to: Merge TTS Paths [Input 2]

### Merge TTS Paths (Merge Node) ✅ NEW — FIXES #7
```yaml
Type:   n8n-nodes-base.merge
Mode:   chooseBranch
# FIX #7: Both TTS paths must merge before PDF generation.
# chooseBranch passes whichever branch executed (only one fires due to TTS IF).
# Input 1: from Decode Google TTS MP3 Binary (Google TTS success)
# Input 2: from ElevenLabs TTS — Fallback
→ Connect to: Api2Pdf — Generate PDF
```

### Api2Pdf — Generate PDF (HTTP Request)
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    https://v2.api2pdf.com/chrome/html
Method: POST
Headers:
  Authorization: "={{ $credentials.api2pdfApiKey }}"
  Content-Type:  application/json
Body (JSON):
  html:      "={{ $json.itineraryHtml }}"
  inlinePdf: false
  fileName:  "={{ ($json.itinerary?.destination?.[0] || 'Trip').replace(/[^a-zA-Z0-9]/g,'_') }}_Itinerary.pdf"
  options:
    printBackground: true
    marginTop:    12mm
    marginBottom: 12mm
continueOnFail: true
Timeout: 30000
→ Connect to: Restore Context After Api2Pdf
```

### Restore Context After Api2Pdf (Code Node) ✅ NEW FIX #32
```javascript
// FIX #32: Api2Pdf HTTP replaces $json with {FileUrl, Success, ...}.
// Restore pipeline data from Merge TTS Paths so email/itinerary survive.
const pdfResponse = $input.first().json;
const original = $('Merge TTS Paths').first().json;

return [{
  json: {
    ...original,
    FileUrl:    pdfResponse.FileUrl    || null,
    pdfSuccess: pdfResponse.Success    === true
  },
  binary: $input.first().binary || {}   // preserve audioFile binary from TTS
}];
```
→ Connect to: PDF Generated Successfully?

### PDF Generated Successfully? (IF Node) ✅ FIXED
```yaml
Type: n8n-nodes-base.if
Mode: ALL
Conditions:
  1. Left: "={{ $json.FileUrl }}"      Op: isNotEmpty
  2. Left: "={{ $json.pdfSuccess }}"    Op: equal   Right: true

TRUE  → Download PDF Binary
FALSE → Set No-PDF Marker
```

### Download PDF Binary (HTTP Request) ✅ FIXED
```yaml
Type:   n8n-nodes-base.httpRequest
URL:    "={{ $json.FileUrl }}"
Method: GET
Response Format: File (binary)
Output Binary Property: pdfFile
continueOnFail: true
→ Connect to: Restore Context After PDF Download
```

### Restore Context After PDF Download (Code Node) ✅ FIXED
```javascript
// FIX: Binary data must be read from $().first().binary, NOT from .json.binary
const original = $('Restore Context After Api2Pdf').first().json;
const originalBinary = $('Restore Context After Api2Pdf').first().binary || {};
const downloadBinary = $input.first().binary || {};

return [{
  json: { ...original },
  binary: {
    ...originalBinary,    // preserve audioFile from TTS path
    ...downloadBinary     // add pdfFile from PDF download
  }
}];
```
→ Connect to: Merge PDF Paths [Input 1]

### Set No-PDF Marker (Code Node) ✅ FIX #46
```javascript
// FIX #46: Set node can drop binary data. Use Code node to explicitly forward audioFile.
const data = $input.first().json;
const existingBinary = $input.first().binary || {};

return [{
  json: { ...data, pdfSuccess: false, FileUrl: null },
  binary: existingBinary   // preserve audioFile from TTS path
}];
```
→ Connect to: Merge PDF Paths [Input 2]

### Merge PDF Paths (Merge Node) ✅ NEW — FIXES #8
```yaml
Type:   n8n-nodes-base.merge
Mode:   chooseBranch
# FIX #8: Both PDF paths must merge before Gmail.
# Input 1: from Restore Context After PDF Download (has pdfFile binary + full context)
# Input 2: from Set No-PDF Marker (no PDF binary, full context preserved)
→ Connect to: Gmail — Send Itinerary Email
```

### Gmail — Send Itinerary Email ✅ FIXED
```yaml
Type:      n8n-nodes-base.gmail
Resource:  message
Operation: send
To:        "={{ $json.email }}"
Subject:   "=Your {{ $json.itinerary.destination?.[0] || 'Trip' }} Travel Plan — {{ $json.itinerary.days?.length || 0 }} Days ✈️"
Message Type: HTML
HTML Body: "={{ $json.itineraryHtml }}"
# FIX #38: Attachment binary properties must reference the binary field names
Attachments:
  - Binary Property: pdfFile     # present if PDF was generated
  - Binary Property: audioFile   # present if TTS succeeded
# n8n Gmail node gracefully skips missing binary properties.
continueOnFail: true
→ Connect to: Calendar Sync — Sub-Workflow
```

### Calendar Sync — Sub-Workflow (Execute Workflow)
```yaml
Type:                 n8n-nodes-base.executeWorkflow
Workflow:             "Calendar Events Creator"   # must exist as a separate n8n workflow
Wait For Completion:  false    # non-blocking — don't delay webhook response
Pass Data:
  itinerary: "={{ $json.itinerary }}"
  email:     "={{ $json.email }}"
→ Connect to: Prepare Memory Update
```

### Gate: Skip Memory (IF Node) ✅ FIX #51 (ERR-1)
```yaml
Type: n8n-nodes-base.if
# Blocked/budget paths set skipMemoryWrite=true in Prepare Memory Update.
# This gate prevents writing stale/empty data to Redis and PostgreSQL.
Condition:
  Left:      "={{ $json.skipMemoryWrite }}"
  Operation: notEqual
  Right:     true

TRUE  → Session Memory — Redis SET   (normal success → write memory)
FALSE → Route by Source              (blocked/budget → skip to response)
```

### Session Memory — Redis SET ✅ FULLY SPECIFIED (FIXES #11)
```yaml
Type:      n8n-nodes-base.redis
Operation: set
Key:       "={{ $json.redisKey }}"
Value:     "={{ $json.redisValue }}"
Key Expiration:
  Expire:  true
  TTL:     "={{ $json.redisTtl }}"    # 86400 seconds = 24 hours
continueOnFail: true
→ Connect to: Save Trip — PostgreSQL
```

### Save Trip — PostgreSQL ✅ FULLY SPECIFIED (FIXES #11)
```yaml
Type:      n8n-nodes-base.postgres
Operation: insert
Table:     trip_plans
Column Mappings:
  id:               "={{ $json.pgInsert.trip_id }}"
  user_email:       "={{ $json.pgInsert.user_email }}"
  session_id:       "={{ $json.pgInsert.session_id }}"
  destination:      "={{ $json.pgInsert.destination }}"
  start_date:       "={{ $json.pgInsert.start_date }}"
  end_date:         "={{ $json.pgInsert.end_date }}"
  status:           confirmed
  itinerary:        "={{ $json.pgInsert.itinerary_json }}"
  confidence_score: "={{ $json.pgInsert.confidence_score }}"
  origin_city:      "={{ $json.pgInsert.origin_city }}"
  origin_iata:      "={{ $json.pgInsert.origin_iata }}"
  destination_iata: "={{ $json.pgInsert.destination_iata }}"
  total_flight_cost: "={{ $json.pgInsert.total_flight_cost }}"
  flight_search_id: "={{ $json.pgInsert.flight_search_id }}"
  has_return_flight: "={{ $json.pgInsert.has_return_flight }}"
  departure_date:   "={{ $json.pgInsert.departure_date }}"
  return_depart_date: "={{ $json.pgInsert.return_depart_date }}"
On Conflict: DO NOTHING
continueOnFail: true
→ Connect to: Route by Source — Chat vs Webhook
```

### Route by Source — Chat vs Webhook (Switch Node) ✅ WIRED INTO ALL PATHS (FIXES #12)
```yaml
Type:   n8n-nodes-base.switch
Field:  "={{ $json.sourceTrigger }}"
Mode:   Rules
Routes:
  - Value: chat    → Output 0 → Format Chat Response
  - Value: webhook → Output 1 → Build Webhook Response
  - Default        → Output 1 → Build Webhook Response

# CRITICAL: Route by Source receives input from ALL terminal paths:
#   - After Save Trip — PostgreSQL (normal success flow)
#   - After Blocked — Travel Only Response (moderation block)
#   - After Ask User for Budget (ask-for-budget response)
#   - After Gate: Skip Memory (when skipMemoryWrite=true)
# All four paths must connect into Route by Source.
```

### Format Chat Response (Code Node) ✅ FIX #47
```javascript
// FIX #47: Chat Trigger UI needs $json.output as a human-readable string.
const data = $input.first().json;

if (data.status === 'blocked') {
  return [{ json: { ...data, output: data.response || 'I can only help with travel planning.' } }];
}
if (data.status === 'needs_input') {
  return [{ json: { ...data, output: data.response || 'Please provide more details.' } }];
}

// Success path — format a human-readable summary
const itin = data.itinerary || {};
const dest = Array.isArray(itin.destination) ? itin.destination.join(', ') : (itin.destination || 'your destination');
const dayCount = Array.isArray(itin.days) ? itin.days.length : 0;
const budget = itin.totalBudget || data.extractedEntities?.budget || '';
const currency = itin.currency || data.extractedEntities?.homeCurrency || '';

let summary = `✈️ Your ${dayCount}-day trip to ${dest} is ready!\n\n`;
if (dayCount > 0) {
  itin.days.forEach(day => {
    summary += `📅 Day ${day.dayNumber || '?'}: ${day.theme || 'Exploration'}\n`;
    (day.activities || []).forEach(a => {
      summary += `   • ${a.name || 'Activity'}${a.startTime ? ' (' + a.startTime + ')' : ''}\n`;
    });
    summary += '\n';
  });
}
if (budget) summary += `💰 Total Budget: ${currency} ${budget}\n`;
if (data.email) summary += `📧 Full itinerary emailed to ${data.email}\n`;

return [{ json: { ...data, output: summary } }];
```
→ Connect to: END (chatTrigger displays $json.output)

### Respond to Webhook ✅ FIXED
```yaml
Type:          n8n-nodes-base.respondToWebhook
Response Code: 200
```
### Prepare Memory Update (Code Node) âœ… FIXED
```javascript
// FIX: Added null-guards for itinerary and sessionId to prevent JSON.stringify crashes
const data = $input.first().json;

// Guard: If we're on blocked/budget-missing path, skip memory update gracefully
if (data.status === 'blocked' || data.status === 'needs_input') {
  return [{ json: { ...data, skipMemoryWrite: true } }];
}

const key  = `travel:session:${data.sessionId || 'unknown'}`;

// Guard: itinerary might be null if Format node failed
const safeItinerary = data.itinerary || { destination: ['Unknown'], days: [], tripId: data.tripId || `trip_${Date.now()}` };

const newTurns = [
  { role: 'user',      content: data.message || '',                      ts: new Date().toISOString() },
  { role: 'assistant', content: JSON.stringify(safeItinerary).slice(0, 5000), ts: new Date().toISOString() }
];

let existing = [];
try { existing = JSON.parse(data.existingMemoryRaw || '[]'); } catch {}

const merged = [...existing, ...newTurns].slice(-20);

return [{
  json: {
    ...data,
    itinerary:  safeItinerary,
    redisKey:   key,
    redisValue: JSON.stringify(merged),
    redisTtl:   86400,
    pgInsert: {
      trip_id:          safeItinerary.tripId             || data.tripId || `trip_${Date.now()}`,
      user_email:       data.email                       || null,
      session_id:       data.sessionId                   || 'unknown',
      destination:      safeItinerary.destination?.[0]    || 'Unknown',
      start_date:       safeItinerary.startDate           || null,
      end_date:         safeItinerary.endDate             || null,
      itinerary_json:   JSON.stringify(safeItinerary),
      confidence_score: data.confidenceScore             || 70,
      // Flight data persistence
      origin_city:       data.extractedEntities?.originCity || data.originCity || null,
      origin_iata:       safeItinerary.flight?.origin?.iata || null,
      destination_iata:  safeItinerary.flight?.destination?.iata || null,
      total_flight_cost: safeItinerary.flight?.actualFlightCost || 0,
      flight_search_id:  safeItinerary.flight?.searchId || null,
      has_return_flight: !!(safeItinerary.flight?.returnDate),
      departure_date:    safeItinerary.flight?.outboundDate || null,
      return_depart_date: safeItinerary.flight?.returnDate || null
    }
  }
}];
```
â†’ Connect to: Gate: Skip Memory

### Build Webhook Response (Code Node) âœ… NEW FIX
```javascript
// FIX: Respond to Webhook must handle 3 different path types:
// 1. Success path (after full pipeline) â€” has itinerary
// 2. Blocked path (moderation) â€” has status: 'blocked'
// 3. Budget-missing path â€” has status: 'needs_input'
// Using $('Prepare Memory Update') CRASHES on blocked/budget paths because
// that node never executed. Instead, use $input.first().json which works on ALL paths.

const data = $input.first().json;

// Blocked or needs-input path â€” simple response
if (data.status === 'blocked' || data.status === 'needs_input') {
  return [{
    json: {
      status:   data.status,
      response: data.response || 'Please try again.',
      sessionId: data.sessionId
    }
  }];
}

// Success path â€” full itinerary response
return [{
  json: {
    status:          'success',
    tripId:          data.itinerary?.tripId || data.tripId,
    itinerary:       data.itinerary || null,
    confidenceScore: data.confidenceScore || 70,
    emailSent:       !!data.email,
    pdfUrl:          data.FileUrl || null,
    audioAvailable:  data.ttsSuccess || false,
    purchasingPower: data.itinerary?.purchasingPower || null,
    localInsights:   data.itinerary?.localInsights || null
  }
}];
```
â†’ Connect to: Respond to Webhook (respondToWebhook node)
```yaml
# The respondToWebhook node sends the JSON from the Code node above.
Body: "={{ $json }}"   # passes through the entire built response
```

> âš ï¸ **DEBUG CHECK (Step 11):** The old version used `$('Prepare Memory Update').first().json`
> which CRASHES when the blocked/budget path runs (because Prepare Memory Update never
> executed on those paths). The new Code node uses `$input.first().json` which is path-safe.

---

# 8. AGENT TOOL CODE

## 8.1 Budget Calculator Tool (Code Node â€” F3, F21, F28)

```javascript
// FIX #43 (LOGIC-2): All parameters received via $fromAI() from Supervisor Agent
const totalBudget = Math.max(Number($fromAI('budget', 'Total trip budget as a number')) || 0, 1);
const days        = Math.max(Number($fromAI('days', 'Number of trip days')) || 1, 1);
const groupSize   = Math.max(Number($fromAI('groupSize', 'Number of travellers')) || 1, 1);
const style       = ($fromAI('travelStyle', 'Travel style: luxury, budget, adventure, cultural, family, romantic, standard') || 'standard').toLowerCase();
const exchangeRate      = Number($fromAI('exchangeRate', 'Exchange rate from home to destination currency, e.g. 14000')) || 0;
const destinationCurrency = $fromAI('destinationCurrency', 'Destination currency ISO code e.g. IDR') || null;
const homeCurrency      = $fromAI('homeCurrency', 'Home currency ISO code e.g. USD') || 'USD';
const sharedCosts       = JSON.parse($fromAI('sharedCosts', 'JSON array of shared costs [{name, amount}] or empty array []') || '[]');
const participants      = JSON.parse($fromAI('participants', 'JSON array of participants [{name, amountPaid}] or empty array []') || '[]');
const currency          = $fromAI('currency', 'Display currency symbol or code') || homeCurrency;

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

const utilization = Math.round((totalEstimated / totalBudget) * 1000) / 10;

// F21: Group Expense Splitter
let splittingLogic = null;

if (groupSize > 1 && sharedCosts.length > 0) {
  const totalShared = sharedCosts.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const perPerson   = totalShared > 0 ? Math.round(totalShared / groupSize) : 0;

  splittingLogic = {
    totalSharedCosts: totalShared,
    perPersonShare:   perPerson,
    breakdown: sharedCosts.map(e => ({
      item:      e.name  || 'Unnamed',
      total:     Number(e.amount) || 0,
      perPerson: Math.round((Number(e.amount) || 0) / groupSize)
    })),
    settlementTable: participants.map(p => {
      const paid = Number(p.amountPaid) || 0;
      return {
        person:  p.name || 'Unknown',
        paid,
        owes:    Math.max(0, perPerson - paid),
        isOwed:  Math.max(0, paid - perPerson)
      };
    }),
    note: `Each person's share: ${perPerson} ${currency}. Settle via bank transfer.`
  };
}

// F28: Purchasing Power Basket
let purchasingPower = null;
const rate    = Number(data.exchangeRate)    || 0;
const destCur = data.destinationCurrency     || null;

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
    alert:          utilization > 95 ? `âš ï¸ Budget at ${utilization}% â€” very tight` : null,
    splittingLogic,
    purchasingPower
  }
}];
```

## 8.2 Wikipedia Post-Processor (Code Node â€” F27)

```javascript
const data = $input.first().json;

if (!data || !data.title || (data.type || '').includes('not_found') || (data.title || '').includes('Error')) {
  return [{ json: { landmark: 'Unknown', summary: 'No information available.', thumbnail: null, culturalTip: null, wikiUrl: null } }];
}

const text = data.extract || '';

function getCulturalTip(t) {
  if (!t) return null;
  const rules = [
    [/remove\s+(?:your\s+)?shoes/i,                              'ðŸ‘Ÿ Remove footwear before entering'],
    [/dress\s+(code|modestly|conservat)/i,                       'ðŸ‘— Dress modestly â€” cover shoulders and knees'],
    [/photography\s+(prohibited|restricted|not\s+allowed)/i,     'ðŸ“¸ Photography restricted â€” check at entrance'],
    [/sacred\s+site|holy\s+(place|ground)/i,                     'ðŸ™ Sacred site â€” maintain silence and respect'],
    [/cover\s+(?:your\s+)?head/i,                                'ðŸ§¢ Head covering required for entry'],
    [/women\s+(must|should|are\s+required)/i,                    'ðŸ§• Women: check local dress code before visiting'],
    [/no\s+(meat|beef|pork)\s+allowed/i,                         'ðŸ¥— Dietary restrictions may apply in this area'],
  ];
  for (const [pat, tip] of rules) { if (pat.test(t)) return tip; }
  return null;
}

return [{ json: {
  landmark:    data.title,
  summary:     text.slice(0, 350) + (text.length > 350 ? 'â€¦' : ''),
  thumbnail:   data.thumbnail?.source || null,
  culturalTip: getCulturalTip(text),
  wikiUrl:     data.content_urls?.desktop?.page || null,
  coordinates: data.coordinates || null
}}];
```

## 8.3 Distance Matrix Post-Processor (Code Node â€” F25)

```javascript
const data = $input.first().json;

if (!data.rows || !data.rows[0]?.elements?.[0]) {
  return [{ json: { needsBuffer: false, travelMinutes: 0, error: 'No distance matrix data' } }];
}

const el = data.rows[0].elements[0];
if (el.status !== 'OK') {
  return [{ json: { needsBuffer: false, travelMinutes: 0, error: `API status: ${el.status}` } }];
}

const seconds   = el.duration_in_traffic?.value ?? el.duration?.value ?? 0;
const minutes   = Math.ceil(seconds / 60);
const THRESHOLD = 45;

if (minutes > THRESHOLD) {
  return [{ json: {
    needsBuffer:   true,
    travelMinutes: minutes,
    transitBuffer: {
      name:        'ðŸš— Rush-Hour Transit Buffer',
      type:        'transit',
      durationMin: minutes,
      note:        `Travel takes ${minutes} min in current traffic â€” consider eating near the previous location.`
    }
  }}];
}

return [{ json: { needsBuffer: false, travelMinutes: minutes } }];
```

## 8.4 Last-Mile Transit Post-Processor (Code Node â€” F29)

```javascript
const data = $input.first().json;

if (!Array.isArray(data.routes) || data.routes.length === 0) {
  return [{ json: {
    mode:          'no_transit_found',
    fallback:      'taxi_or_shuttle',
    displayText:   'No direct public transit found. Consider a pre-booked taxi or airport shuttle.',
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
  `${s.vehicleType} ${s.lineName}: ${s.from} â†’ ${s.to} (${s.numStops} stops, ${s.duration})`
);

const totalWalk = walkSteps.reduce((t, s) => t + (s.duration?.value || 0), 0);
if (totalWalk > 120) displayLines.push(`ðŸš¶ Walking: ~${Math.ceil(totalWalk / 60)} min total`);

return [{ json: {
  mode:           'public_transit',
  transitSummary: summary,
  totalDuration:  leg.duration?.text  || 'Unknown',
  totalDistance:  leg.distance?.text  || 'Unknown',
  displayText:    displayLines.join('\n') || 'See Google Maps for transit details',
  googleMapsLink: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(data.origin||'')}&destination=${encodeURIComponent(data.destination||'')}&travelmode=transit`
}}];
```

## 8.5 Calendar Event Formatter (Code Node â€” F8, F22)

```javascript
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

  for (const act of acts) {
    if (!act.startTime || !act.endTime) continue;
    events.push({
      summary:  `${act.name || 'Activity'} â€” ${dest}`,
      description: [
        act.description || '',
        act.cost           ? `ðŸ’° Est. cost: ${curr} ${act.cost}`         : '',
        act.address        ? `ðŸ“ ${act.address}`                          : '',
        act.localGuide?.culturalTip ? `âš ï¸ ${act.localGuide.culturalTip}` : '',
        act.googleMapsLink ? `ðŸ—ºï¸ ${act.googleMapsLink}`                   : ''
      ].filter(Boolean).join('\n'),
      location: act.address || dest,
      start:    { dateTime: act.startTime, timeZone: tz },
      end:      { dateTime: act.endTime,   timeZone: tz },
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

  if (day.hotel && day.date) {
    events.push({
      summary:     `ðŸ¨ Check-in: ${day.hotel.name || 'Hotel'}`,
      description: `Hotel: ${day.hotel.name || ''}\nAddress: ${day.hotel.address || ''}\nBooking: ${day.hotel.bookingLink || 'See email'}`,
      location:    day.hotel.address || dest,
      start:       { dateTime: `${day.date}T15:00:00`, timeZone: tz },
      end:         { dateTime: `${day.date}T16:00:00`, timeZone: tz },
      additionalFields: {
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 60 },
            { method: 'email', minutes: 1440 }
          ]
        }
      }
    });
  }

  if (day.lastMileTransit?.departureTime && day.lastMileTransit?.arrivalTime) {
    events.push({
      summary:     'ðŸš‡ Airport Transfer',
      description: day.lastMileTransit.displayText || 'Public transit to hotel',
      location:    dest,
      start:       { dateTime: day.lastMileTransit.departureTime, timeZone: tz },
      end:         { dateTime: day.lastMileTransit.arrivalTime,   timeZone: tz },
      additionalFields: {
        reminders: {
          useDefault: false,
          overrides: [{ method: 'popup', minutes: 45 }]
        }
      }
    });
  }
}

return [{ json: { events, totalEvents: events.length, tripId: itin.tripId, userEmail: itin.userEmail } }];
```

---

## 8.6 Flight Search Tool (Code Node â€” Tool 10)

```javascript
// Tool 10: Flight Search via SerpApi Google Flights
// Called by Supervisor Agent AFTER ExchangeRate and BEFORE Budget Calculator
// Parameters received via $fromAI() from Supervisor
const destination = $fromAI('destination', 'Destination city or IATA code', 'string');
const originCity  = $fromAI('originCity', 'Origin city or IATA code provided by user', 'string');
const outboundDate = $fromAI('outboundDate', 'Departure date YYYY-MM-DD', 'string');
const returnDate  = $fromAI('returnDate', 'Return date YYYY-MM-DD or empty for one-way', 'string') || null;
const cabinClass  = $fromAI('cabinClass', 'economy/business/first/premium_economy', 'string') || 'economy';
const adults      = Number($fromAI('adults', 'Number of adult passengers', 'number')) || 1;
const currency    = $fromAI('currency', 'Currency code e.g. USD, INR', 'string') || 'USD';

// IATA Resolver â€” common cities
const IATA_MAP = {
  'mumbai':'BOM','delhi':'DEL','bangalore':'BLR','chennai':'MAA','kolkata':'CCU',
  'hyderabad':'HYD','jaipur':'JAI','goa':'GOI','ahmedabad':'AMD','pune':'PNQ',
  'new york':'JFK','los angeles':'LAX','london':'LHR','paris':'CDG','tokyo':'NRT',
  'dubai':'DXB','singapore':'SIN','bangkok':'BKK','bali':'DPS','hong kong':'HKG',
  'sydney':'SYD','rome':'FCO','barcelona':'BCN','istanbul':'IST','kuala lumpur':'KUL',
  'toronto':'YYZ','san francisco':'SFO','amsterdam':'AMS','frankfurt':'FRA','seoul':'ICN',
  'taipei':'TPE','manila':'MNL','cairo':'CAI','nairobi':'NBO','cape town':'CPT',
  'mexico city':'MEX','sao paulo':'GRU','buenos aires':'EZE','lima':'LIM','bogota':'BOG'
};

function resolveIATA(city) {
  if (!city) return null;
  if (/^[A-Z]{3}$/.test(city)) return city;
  const key = city.toLowerCase().trim();
  return IATA_MAP[key] || null;
}

const originIATA = resolveIATA(originCity);
const destIATA   = resolveIATA(destination);

// If IATA codes cannot be resolved, return manual search link
if (!originIATA || !destIATA) {
  const fallbackUrl = `https://www.google.com/travel/flights?q=flights+from+${encodeURIComponent(originCity)}+to+${encodeURIComponent(destination)}+on+${outboundDate}`;
  return [{ json: {
    searchFailed: true,
    reason: `Could not resolve IATA: origin=${originCity}(${originIATA}), dest=${destination}(${destIATA})`,
    manualSearchLink: fallbackUrl,
    actualFlightCost: 0
  }}];
}

// SerpApi Google Flights search
const serpApiKey = (await this.getCredentials('serpApi')).apiKey;
const cabinMap = { economy: 1, premium_economy: 2, business: 3, first: 4 };

const params = new URLSearchParams({
  engine: 'google_flights',
  departure_id: originIATA,
  arrival_id: destIATA,
  outbound_date: outboundDate,
  type: returnDate ? '1' : '2',   // 1=round trip, 2=one way
  travel_class: String(cabinMap[cabinClass] || 1),
  adults: String(adults),
  currency: currency.toUpperCase(),
  hl: 'en',
  api_key: serpApiKey
});
if (returnDate) params.append('return_date', returnDate);

let data;
try {
  const resp = await this.helpers.request({
    method: 'GET',
    url: `https://serpapi.com/search.json?${params.toString()}`,
    json: true,
    timeout: 20000
  });
  data = resp;
} catch (err) {
  // Fallback: return manual search link
  return [{ json: {
    searchFailed: true,
    reason: `SerpApi error: ${err.message}`,
    manualSearchLink: `https://www.google.com/travel/flights?q=flights+${originIATA}+to+${destIATA}+${outboundDate}`,
    actualFlightCost: 0
  }}];
}

const allFlights = [...(data.best_flights || []), ...(data.other_flights || [])];

if (allFlights.length === 0) {
  return [{ json: {
    searchFailed: true,
    reason: 'No flights found for this route/date',
    manualSearchLink: `https://www.google.com/travel/flights?q=flights+${originIATA}+to+${destIATA}+${outboundDate}`,
    actualFlightCost: 0
  }}];
}

// Process top 3 results
function processFlightOption(flight, rank) {
  const segments = (flight.flights || []).map(seg => ({
    airline:              seg.airline || 'Unknown',
    flightNumber:         seg.flight_number || '',
    departureAirport:     seg.departure_airport?.id || originIATA,
    departureAirportName: seg.departure_airport?.name || originCity,
    departureTime:        seg.departure_airport?.time || '',
    departureTerminal:    seg.departure_airport?.terminal || null,
    arrivalAirport:       seg.arrival_airport?.id || destIATA,
    arrivalAirportName:   seg.arrival_airport?.name || destination,
    arrivalTime:          seg.arrival_airport?.time || '',
    arrivalTerminal:      seg.arrival_airport?.terminal || null,
    durationMinutes:      seg.duration || 0,
    airplane:             seg.airplane || '',
    legroom:              seg.legroom || null
  }));

  const layovers = (flight.layovers || []).map(l => ({
    airportId:       l.id || '',
    airportName:     l.name || '',
    durationMinutes: l.duration || 0
  }));

  const totalDuration = segments.reduce((s, seg) => s + seg.durationMinutes, 0)
                      + layovers.reduce((s, l) => s + l.durationMinutes, 0);

  return {
    rank,
    price:               flight.price || 0,
    pricePerPerson:      Math.round((flight.price || 0) / adults),
    currency,
    airline:             segments[0]?.airline || 'Unknown',
    cabinClass,
    type:                flight.type === 1 ? 'direct' : 'connecting',
    stops:               layovers.length,
    totalDurationMinutes: totalDuration,
    segments,
    layovers,
    bookingLink:         flight.booking_token
      ? `https://www.google.com/travel/flights/booking?token=${flight.booking_token}`
      : `https://www.google.com/travel/flights?q=flights+${originIATA}+to+${destIATA}+${outboundDate}`,
    baggageAllowance: {
      cabin:   { weightKg: cabinClass === 'economy' ? 7 : 10 },
      checked: { pieces: cabinClass === 'economy' ? 1 : 2, weightKg: cabinClass === 'economy' ? 23 : 32 }
    }
  };
}

const top3 = allFlights.slice(0, 3).map((f, i) => processFlightOption(f, i + 1));
const cheapest = top3.reduce((a, b) => (a.price < b.price ? a : b));
const fastest  = top3.reduce((a, b) => (a.totalDurationMinutes < b.totalDurationMinutes ? a : b));

return [{ json: {
  searchFailed: false,
  origin: { city: originCity, iata: originIATA },
  destination: { city: destination, iata: destIATA },
  outboundDate, returnDate, cabinClass, adults, currency,
  results: top3,
  cheapest: { price: cheapest.price, airline: cheapest.airline, duration: cheapest.totalDurationMinutes },
  fastest:  { price: fastest.price,  airline: fastest.airline,  duration: fastest.totalDurationMinutes },
  actualFlightCost: cheapest.price,
  searchedAt: new Date().toISOString(),
  searchId: `fs_${Date.now()}`
}}];
```

---

# 9. STANDALONE WORKFLOWS (FIXED)

## 9.1 F20 â€” Auto Replanning Cron Workflow âœ… FIXED

> Separate n8n workflow. Set **Active = ON** independently.

```
Cron Trigger: 0 */6 * * *   (runs at 00:00, 06:00, 12:00, 18:00 UTC)
  â†“
PostgreSQL SELECT:
  SELECT id, destination, user_email, itinerary
  FROM trip_plans
  WHERE status = 'confirmed'
    AND start_date >= CURRENT_DATE
    AND start_date <= CURRENT_DATE + INTERVAL '7 days'
  â†“
IF: {{ $input.all().length > 0 }}  # FIX #40: PG returns items not array â€” use $input.all()
  FALSE â†’ Stop (no active trips)
  TRUE  â†“
Split In Batches: batchSize=1  (one trip at a time to avoid API rate limits)
  â†“
[FIX #18] Context Isolation Code Node:
  Parse itinerary JSON safely before weather check
  â†“
HTTP Request: OpenWeatherMap 5-day Forecast
  URL:    https://api.openweathermap.org/data/2.5/forecast
  Params: q={{ $json.destination }}, cnt=40, units=metric, appid=CREDENTIAL
  Authentication: Query Param Auth â†’ appid = openWeatherMapApiKey
  continueOnFail: true
  â†“
[FIX #39] Restore Context After Weather HTTP:
  Merges weather API response (list) with Context Isolation output
  â†“
Code Node: Disruption Detector (see code below)
  â†“
IF: {{ $json.needsReplan === true }}
  FALSE:
    PostgreSQL: UPDATE trip_plans SET last_weather_check=NOW() WHERE id='{{ $json.tripId }}'
  TRUE:
    HTTP Request: Trigger Main Workflow
      URL:    https://YOUR_N8N_DOMAIN/webhook/travel-assistant
      Method: POST
      Body:
        message:   "WEATHER_REPLAN: {{ $json.disruptions[0].reason }} on Day {{ $json.disruptions[0].dayNumber }}. Swap affected outdoor activities with indoor alternatives."
        sessionId: "replan_{{ $json.tripId }}"
        email:     "{{ $json.userEmail }}"
      â†“
    Gmail: Send update notification
      Subject: "â›ˆï¸ Itinerary Updated: {{ $json.destination }} â€” Weather Change"
```

**Context Isolation Code Node (FIX #18):**
```javascript
// FIX #18: Isolate each trip's context to prevent data bleeding between batches
const data = $input.first().json;

let itinerary;
try {
  itinerary = typeof data.itinerary === 'string'
    ? JSON.parse(data.itinerary)
    : (data.itinerary || {});
} catch {
  return [{ json: { needsReplan: false, error: 'Could not parse itinerary JSON', tripId: data.id } }];
}

return [{
  json: {
    tripId:      data.id,
    destination: itinerary.destination?.[0] || data.destination || '',
    userEmail:   itinerary.userEmail        || data.user_email  || '',
    itinerary,
    // Pass forward only what's needed â€” prevents stale fields from prior batch items
    _isolated:   true
  }
}];
```

**Restore Context After Weather HTTP (Code Node) âœ… FIX #39 â€” CTX-1:**
```javascript
// FIX #39: OpenWeatherMap HTTP replaces $json with weather response.
// Restore the pipeline data from Context Isolation and attach weather list.
const data = $input.first().json;
const original = $('Context Isolation').first()?.json || {};

return [{
  json: {
    ...original,
    list: data.list || [],
    weatherCity: data.city?.name || original.destination || 'Unknown'
  }
}];
```

**Disruption Detector Code Node âœ… UPDATED:**
```javascript
const data = $input.first().json;
const itin = data.itinerary;  // now available thanks to Restore Context
const forecastList = data.list;

if (!Array.isArray(forecastList)) {
  return [{ json: { needsReplan: false, tripId: data.tripId, error: 'No forecast data' } }];
}
if (!Array.isArray(itin?.days)) {
  return [{ json: { needsReplan: false, tripId: data.tripId, error: 'Invalid itinerary days' } }];
}

const RAIN_PCT_THRESHOLD = 80;
const OUTDOOR_TYPES = new Set([
  'nature','adventure','trekking','beach','hiking',
  'outdoor','water sport','park','cycling','snorkeling','surfing'
]);

const disruptions = [];

for (const day of itin.days) {
  if (!day.date) continue;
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

const dest = Array.isArray(itin.destination) ? itin.destination[0] : (itin.destination || 'Unknown');

return [{ json: {
  needsReplan:  disruptions.length > 0,
  disruptions,
  tripId:       data.tripId,
  userEmail:    data.userEmail,
  destination:  dest
}}];
```

---

## 9.2 F22 â€” One-Click Calendar Sync Workflow âœ… FIXED (Security Added)

> Separate n8n workflow. Triggered by button click in email.

```
Webhook Trigger: GET /webhook/calendar-sync
  Query Params: tripId, email, token
  Response Mode: responseNode
  â†“
[FIX #16] HMAC Token Verification Code Node:
  Verify token before doing anything
  â†“
IF: tokenValid === true
  FALSE â†’ Respond: "Invalid or expired link."
  TRUE  â†“
Respond to Webhook IMMEDIATELY:
  <html><body><h2>Syncing your calendar...</h2><p>Check Google Calendar in ~30 seconds.</p></body></html>
  â†“
PostgreSQL SELECT:
  SELECT id, itinerary, user_email FROM trip_plans
  WHERE id = '{{ $json.query.tripId }}'
    AND user_email = '{{ $json.query.email }}'
  â†“
IF: row returned (check {{ $json.id }} isNotEmpty)
  FALSE â†’ Log "Trip not found for this email" â†’ Stop
  TRUE  â†“
Code Node: Parse Itinerary JSON
  â†“
Code Node C1: Calendar Event Formatter (Section 8.5)
  â†“
Split Out: field="events"
  â†“
Delay: 300ms   (stay under Google Calendar rate limit)
  â†“
Google Calendar: Create Event
  Calendar ID: primary
  Title:       "={{ $json.summary }}"
  Start:       "={{ $json.start.dateTime }}"
  End:         "={{ $json.end.dateTime }}"
  Timezone:    "={{ $json.start.timeZone }}"
  Description: "={{ $json.description }}"
  Location:    "={{ $json.location }}"
  Additional Fields â†’ Reminders: (from $json.additionalFields.reminders)
  continueOnFail: true
  â†“
PostgreSQL UPDATE:
  SET calendar_synced=true, calendar_sync_date=NOW()
  WHERE id='{{ $json.tripId }}'
```

**HMAC Token Verification Code Node (FIX #16):**
```javascript
// FIX #16: Verify the calendar sync token to prevent unauthorized syncing
const data = $input.first().json;
const tripId    = data.query?.tripId  || '';
const email     = data.query?.email   || '';
const token     = data.query?.token   || '';

// FIX BUG-46: Verify using HMAC (must match Build: HTML Itinerary's generation logic)
const crypto = require('crypto');
const secret = process.env.CALENDAR_SYNC_SECRET || 'orchtravelai-default-secret-change-me';
const tokenBase    = `${tripId}:${email}`;
const expectedToken = crypto.createHmac('sha256', secret).update(tokenBase).digest('hex').slice(0, 32);

const tokenValid = token === expectedToken && tripId.length > 0 && email.includes('@');

return [{ json: { ...data, tokenValid, tripId, email } }];
```

---

## 9.3 F23 â€” Flight Price Watch Workflow âœ… FIXED

> Separate n8n workflow. Uses self-webhook loop pattern.

```
Webhook Trigger: POST /webhook/price-watch
  Response Mode: responseNode
  â†“
[FIX #17] Check if this is a loop iteration or fresh start:
  Code Node: Detect loop vs first call
  â†“
IF: isLoopIteration === false (first call from user)
  TRUE â†’ Respond to Webhook: { "status": "watching", "message": "Price watch activated!" }
  FALSE â†’ Skip respond (already responded on first call)
  â†“ (both paths continue)
IF: {{ $json.checkCount >= $json.maxChecks }}
  TRUE:
    Gmail: "âŒ› Price Watch Expired"
    â†’ STOP
  FALSE â†“
Wait Node: 24 hours
  â†“
HTTP Request: SerpApi Flight Search
  URL:    https://serpapi.com/search
  Params:
    engine:         google_flights
    departure_id:   "={{ $json.origin }}"
    arrival_id:     "={{ $json.destination }}"
    outbound_date:  "={{ $json.date }}"
    currency:       "={{ $json.currency }}"
    api_key:        "={{ $credentials.serpApiKey }}"
  continueOnFail: true
  â†“
[FIX #41] Restore Context After SerpApi:
  Merges flight search results with pipeline state
  â†“
Code Node: Price Check (see below)
  â†“
IF: {{ $json.priceHit === true }}
  TRUE:
    Gmail: "âœˆï¸ Price Alert!"
    â†’ STOP
  FALSE:
    HTTP Request: Self-webhook (re-trigger)
      URL:    https://YOUR_N8N_DOMAIN/webhook/price-watch
      Method: POST
      Body:   all state fields with updated checkCount + isLoopIteration=true
```

**Restore Context After SerpApi (Code Node) âœ… FIX #41 â€” CTX-2:**
```javascript
// FIX #41: SerpApi HTTP replaces $json with flight search results.
// Restore pipeline state from Detect Loop node and attach flight data.
const data = $input.first().json;
const original = $('Detect Loop vs First Call').first()?.json || {};

return [{
  json: {
    ...original,
    best_flights:  data.best_flights  || [],
    other_flights: data.other_flights || [],
    search_metadata: data.search_metadata || null
  }
}];
```

**Detect Loop vs First Call (FIX #17):**
```javascript
// FIX #17: Prevent Respond to Webhook from firing on loop iterations
const data = $input.first().json;
return [{
  json: {
    ...data,
    isLoopIteration: data.isLoopIteration === true,
    checkCount:      Number(data.checkCount)   || 0,
    maxChecks:       Number(data.maxChecks)    || 7,   // FIX #49 (PERF-1): Reduced from 14 to 7 â€” max 7Ã—24h = 168h, matches EXECUTIONS_DATA_MAX_AGE=168
    bestPriceSeen:   Number(data.bestPriceSeen) || 999999
  }
}];
```

**Price Check Code Node:**
```javascript
const data = $input.first().json;
const allFlights   = [...(data.best_flights||[]), ...(data.other_flights||[])];
const currentPrice = allFlights.length > 0 ? (Number(allFlights[0].price) || Infinity) : Infinity;
const bestPriceSeen = Math.min(Number(data.bestPriceSeen) || Infinity, currentPrice);
const priceHit      = isFinite(currentPrice) && currentPrice <= Number(data.targetPrice);
const bookingUrl    = `https://www.google.com/flights?hl=en#flt/${data.origin}.${data.destination}.${data.date}`;

return [{
  json: {
    ...data,
    currentPrice,
    bestPriceSeen,
    priceHit,
    checkCount:       (Number(data.checkCount) || 0) + 1,
    isLoopIteration:  true,   // mark as loop for next iteration
    bookingUrl
  }
}];
```

**Self-Webhook Re-trigger Body (Code Node) âœ… FIX #42 â€” CONN-1:**
```javascript
// FIX #42: Complete self-webhook body â€” every field needed for next iteration.
const data = $input.first().json;

return [{
  json: {
    origin:          data.origin          || '',
    destination:     data.destination     || '',
    date:            data.date            || '',
    currency:        data.currency        || 'USD',
    targetPrice:     Number(data.targetPrice) || 0,
    email:           data.email           || '',
    maxChecks:       Number(data.maxChecks)   || 14,
    bestPriceSeen:   Number(data.bestPriceSeen) || 999999,
    checkCount:      Number(data.checkCount)  || 0,
    isLoopIteration: true,
    currentPrice:    Number(data.currentPrice) || null,
    bookingUrl:      data.bookingUrl      || null
  }
}];
```
â†’ This JSON is sent as the POST body to the self-webhook HTTP Request node.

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
  "calendarSyncToken": "dHJpcF8xNzEyMDAwMDAwMDA",

  "budgetSummary": {
    "totalBudget":     80000,
    "totalEstimated":  74200,
    "utilization":     92.8,
    "feasible":        true,
    "alert":           null,
    "breakdown": {
      "accommodation": { "total": 28000, "perDay": 5600,  "perPersonPerDay": 2800 },
      "food":          { "total": 16000, "perDay": 3200,  "perPersonPerDay": 1600 },
      "transport":     { "total": 12000, "perDay": 2400,  "perPersonPerDay": 1200 },
      "activities":    { "total": 16000, "perDay": 3200,  "perPersonPerDay": 1600 },
      "misc":          { "total":  8000, "perDay": 1600,  "perPersonPerDay":  800 }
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
    "advisories": ["Visa on arrival at airport", "Dengue prevention â€” use repellent", "Traffic heavy â€” use Grab app"],
    "emergencyContacts": { "international": "112", "police": "110", "ambulance": "118" },
    "travelInsuranceRecommended": false
  },

  "localInsights": {
    "hiddenGems": [
      { "title": "Ceking Rice Terrace Warung", "snippet": "Better views than Tegallalang with fewer crowds â€” open at 7am", "url": "reddit.com/r/travel/...", "source": "Reddit" }
    ],
    "overrated": [
      { "title": "Kuta Beach", "snippet": "Very touristy, better beaches elsewhere in Bali", "url": "reddit.com/r/travel/...", "source": "Reddit" }
    ],
    "searchedFor": "Bali"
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
        "rating":        4.7,
        "bookingLink":   "https://booking.com/hotel/id/katamama.html"
      },
      "lastMileTransit": {
        "mode":          "public_transit",
        "departureTime": "2026-04-01T14:00:00",
        "arrivalTime":   "2026-04-01T14:40:00",
        "totalDuration": "40 mins",
        "totalDistance": "14.2 km",
        "displayText":   "Kura-Kura Bus: DPS Airport â†’ Seminyak (Direct, 40 min, IDR 80,000)\nðŸš¶ Walk: Bus stop â†’ Hotel (5 min, 350m)",
        "googleMapsLink":"https://maps.google.com/..."
      },
      "activities": [
        {
          "name":          "Tanah Lot Temple",
          "type":          "cultural",
          "startTime":     "2026-04-01T16:00:00",
          "endTime":       "2026-04-01T18:30:00",
          "cost":          300,
          "description":   "Iconic sea temple perched on a rock â€” best visited at sunset",
          "address":       "Beraban, Kediri, Tabanan, Bali",
          "lat":           -8.6210,
          "lng":           115.0866,
          "googleMapsLink":"https://maps.google.com/place/Tanah+Lot",
          "crowdLevel":    "high",
          "localGuide": {
            "landmark":    "Tanah Lot",
            "summary":     "Tanah Lot is a rock island off the Bali coast...",
            "culturalTip": "ðŸ‘— Dress modestly â€” cover shoulders and knees. Sarongs available at entrance.",
            "thumbnail":   null,
            "wikiUrl":     "https://en.wikipedia.org/wiki/Tanah_Lot"
          },
          "transitToNext": { "travelMinutes": 20, "needsBuffer": false, "mode": "driving" }
        }
      ],
      "meals": [
        { "type": "dinner", "restaurant": "Mozaic Restaurant", "cuisine": "French-Indonesian", "estimatedCost": 1800, "address": "Jl. Raya Sanggingan, Ubud" }
      ]
    }
  ]
}
```

---

# 11. EMAIL STRUCTURE

```
Subject: Your Bali Travel Plan â€” 5 Days âœˆï¸ (PDF + Audio Attached)
Attachments:
  1. Bali_Itinerary.pdf    (from Api2Pdf â€” omitted if Api2Pdf fails)
  2. Day1_Briefing.mp3     (from Google Cloud TTS â€” omitted if both TTS fail)

EMAIL BODY:
â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
[1] Trip Overview (destination, dates, group, style, budget)
[2] Budget Breakdown Table
[3] Purchasing Power Index (F28)
[4] Day-by-Day
    â”œâ”€â”€ Airport Transfer (F29)
    â”œâ”€â”€ Activities (time, cost, address, Maps link)
    â”‚     â”œâ”€â”€ Wikipedia summary + etiquette tip (F27)
    â”‚     â””â”€â”€ Rush-hour transit note if >45 min (F25)
    â”œâ”€â”€ Hotel details + booking link
    â””â”€â”€ Daily meals
[5] Local Insights from Reddit (F24)
[6] Safety Information
[7] Group Expense Split (if groupSize > 1, F21)
[8] [Button: âœ… Sync All Events to Google Calendar] (F22)
[Footer] Confidence score | OrchTravelAI v3.2
â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”â”
```

---

# 12. ERROR HANDLING

## 12.1 LLM Failover Chain (Implemented in LLM Failover Wrapper)
```
Gemini 2.0 Flash â†’ GPT-4o (via LLM Failover Wrapper) â†’ Claude 3.5 Sonnet
â†’ All fail: Return { parseError: true, errorMessage: "Service temporarily unavailable" }
```

## 12.2 TTS Failover Chain (Google TTS â†’ ElevenLabs â†’ Merge)
```
Google Cloud TTS â†’ ElevenLabs â†’ Email sent without audio (graceful skip)
```

## 12.3 Graceful Degradation Table

| Feature | Failure Condition | Behavior | User Impact |
|---|---|---|---|
| F26 PDF | Api2Pdf returns error | Node 17d passes through; Gmail skips pdfFile binary | HTML email only |
| F27 Cultural | Wikipedia 404 | `localGuide: null`; activity still listed | No history/etiquette tip |
| F24 Reddit | Tavily fails | `localInsights: null` | No Reddit section |
| F28 Currency | ExchangeRate fails | `purchasingPower: null` | No cost basket |
| F29 Transit | No routes found | Taxi/shuttle text fallback | Manual transit lookup |
| F20 Weather | OWM fails | Skip cycle, retry in 6h | No disruption alert |
| F23 Flights | SerpApi fails | Retry next day; stop after maxChecks | Email expiry notification |
| F22 Calendar | Google Calendar fails | Log error; .ics manual import message | Manual import |
| F30 TTS | All TTS fail | Email without MP3 | HTML email only |
| F7 Email | Gmail fails | Log + continueOnFail | Manual follow-up |
| F5 RAG | PGVector fails | Skip RAG, LLM knowledge only | Slightly less grounded |
| Memory | Redis down | Empty context (continueOnFail) | User re-states prefs |
| Supervisor | All LLMs fail | Node 11b error JSON | User sees error message |

## 12.4 Required Settings on ALL HTTP Request Nodes
```yaml
continueOnFail:   true
retryOnFail:      true
maxTries:         3
waitBetweenTries: 1000   # ms
timeout:          15000  # 15 seconds
```

## 12.5 Global Error Workflow
```yaml
Set as Error Workflow in: n8n Settings â†’ Error Workflow

Nodes:
  1. Error Trigger
  2. Set Node: Extract error details
       workflowName:  "={{ $json.workflow.name }}"
       nodeName:      "={{ $json.execution.lastNodeExecuted }}"
       errorMessage:  "={{ $json.execution.error.message }}"
       timestamp:     "={{ new Date().toISOString() }}"
  3. PostgreSQL INSERT INTO error_logs (workflow_name, node_name, error_message, created_at)
  4. Gmail (optional): Alert dev team for critical failures
```

---

# 13. API CREDENTIALS

**Store ALL credentials in n8n â†’ Settings â†’ Credentials. Never hardcode.**

| Credential Name | n8n Type | Used In | Free Tier |
|---|---|---|---|
| `openAiApiKey` | Header Auth | Whisper STT, Moderation, GPT-4o fallback | Pay-per-use |
| `googleGeminiApiKey` | Query Param (key=) | Supervisor Agent, Quality Judge | Free tier |
| `elevenLabsApiKey` | Header Auth (xi-api-key) | TTS fallback | 10k chars/month |
| `elevenLabsVoiceId` | Plaintext | TTS voice selection | â€” |
| `googleMapsApiKey` | Query Param (key=) | Directions, Matrix, Places | $200 credit/month |
| `googleCloudApiKey` | Query Param (key=) | Google Cloud TTS | 4M chars/month |
| `gmailOAuth2` | OAuth2 (Google) | Gmail send | Free |
| `googleCalendarOAuth2` | OAuth2 (Google) | Calendar events | Free |
| `openWeatherMapApiKey` | Query Param (appid=) | 5-day forecast | 60 calls/min |
| `serpApiKey` | Query Param (api_key=) | Flights, Hotels, Price Watch | 100/month |
| `tavilyApiKey` | JSON body param | Reddit sentiment | 1,000/month |
| `exchangeRateApiKey` | URL path segment | Currency rates | 1,500/month |
| `api2pdfApiKey` | Header (Authorization) | PDF generation | 100 PDFs/month |
| `postgresqlConnection` | PostgreSQL | All DB operations | Self-hosted |
| `redisConnection` | Redis | Session memory, queues | Self-hosted |

---

# 14. DATABASE SCHEMA

```sql
-- Core trips table
CREATE TABLE trip_plans (
  id                  VARCHAR(50)  PRIMARY KEY,
  user_email          VARCHAR(255),
  session_id          VARCHAR(100),
  destination         VARCHAR(255),
  start_date          DATE,
  end_date            DATE,
  status              VARCHAR(20)  DEFAULT 'confirmed',
  itinerary           JSONB,
  confidence_score    INTEGER,
  calendar_synced     BOOLEAN      DEFAULT false,
  calendar_sync_date  TIMESTAMP,
  last_weather_check  TIMESTAMP,
  price_watch_active  BOOLEAN      DEFAULT false,
  created_at          TIMESTAMP    DEFAULT NOW(),
  updated_at          TIMESTAMP    DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
BEFORE UPDATE ON trip_plans
FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- Conversation history
CREATE TABLE conversations (
  id          SERIAL       PRIMARY KEY,
  session_id  VARCHAR(100),
  role        VARCHAR(20),
  content     TEXT,
  trip_id     VARCHAR(50),
  created_at  TIMESTAMP    DEFAULT NOW()
);

-- Agent execution observability
CREATE TABLE agent_executions (
  id              SERIAL       PRIMARY KEY,
  session_id      VARCHAR(100),
  trip_id         VARCHAR(50),
  tool_name       VARCHAR(100),
  input_summary   TEXT,
  output_summary  TEXT,
  duration_ms     INTEGER,
  success         BOOLEAN,
  error_message   TEXT,
  created_at      TIMESTAMP    DEFAULT NOW()
);

-- Error logs
CREATE TABLE error_logs (
  id            SERIAL       PRIMARY KEY,
  workflow_name VARCHAR(255),
  node_name     VARCHAR(255),
  error_message TEXT,
  session_id    VARCHAR(100),
  created_at    TIMESTAMP    DEFAULT NOW()
);

-- RAG knowledge base (pgvector)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE knowledge_base (
  id         SERIAL      PRIMARY KEY,
  content    TEXT,
  embedding  vector(1536),
  metadata   JSONB,
  created_at TIMESTAMP   DEFAULT NOW()
);

-- Use HNSW (works on empty tables; IVFFlat requires populated data):
CREATE INDEX ON knowledge_base USING hnsw (embedding vector_cosine_ops);

-- Performance indexes
CREATE INDEX idx_trip_plans_email       ON trip_plans (user_email);
CREATE INDEX idx_trip_plans_status_date ON trip_plans (status, start_date);
CREATE INDEX idx_conversations_session  ON conversations (session_id);
CREATE INDEX idx_error_logs_workflow    ON error_logs (workflow_name, created_at DESC);

-- â•â•â• FLIGHT SYSTEM TABLES (NEW) â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

-- Flight columns on trip_plans
ALTER TABLE trip_plans
  ADD COLUMN IF NOT EXISTS origin_city       VARCHAR(100),
  ADD COLUMN IF NOT EXISTS origin_iata       CHAR(3),
  ADD COLUMN IF NOT EXISTS destination_iata  CHAR(3),
  ADD COLUMN IF NOT EXISTS total_flight_cost DECIMAL(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS flight_search_id  VARCHAR(50),
  ADD COLUMN IF NOT EXISTS has_return_flight BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS departure_date    DATE,
  ADD COLUMN IF NOT EXISTS return_depart_date DATE;

-- Flight search history
CREATE TABLE IF NOT EXISTS flight_searches (
  search_id     VARCHAR(50)  PRIMARY KEY,
  trip_id       VARCHAR(50)  REFERENCES trip_plans(id) ON DELETE SET NULL,
  session_id    VARCHAR(100),
  origin_iata   CHAR(3)      NOT NULL,
  dest_iata     CHAR(3)      NOT NULL,
  outbound_date DATE         NOT NULL,
  return_date   DATE,
  cabin_class   VARCHAR(20)  DEFAULT 'economy',
  adults        INTEGER      DEFAULT 1,
  cheapest_price    DECIMAL(10,2),
  fastest_duration  INTEGER,
  raw_results       JSONB,
  api_source        VARCHAR(30) DEFAULT 'serpapi',
  currency          VARCHAR(3)  DEFAULT 'USD',
  searched_at       TIMESTAMP   DEFAULT NOW()
);

-- Selected flights
CREATE TABLE IF NOT EXISTS flight_selections (
  selection_id  VARCHAR(50)  PRIMARY KEY,
  trip_id       VARCHAR(50)  REFERENCES trip_plans(id) ON DELETE CASCADE,
  search_id     VARCHAR(50)  REFERENCES flight_searches(search_id),
  leg_json      JSONB        NOT NULL,
  leg_type      VARCHAR(30)  NOT NULL,
  booking_link  TEXT,
  booking_ref   VARCHAR(50),
  price_at_selection DECIMAL(10,2),
  selected_at   TIMESTAMP DEFAULT NOW()
);

-- Extended price watch
CREATE TABLE IF NOT EXISTS price_watch_extended (
  watch_id    SERIAL       PRIMARY KEY,
  trip_id     VARCHAR(50)  REFERENCES trip_plans(id) ON DELETE SET NULL,
  user_email  VARCHAR(255) NOT NULL,
  origin_iata CHAR(3)      NOT NULL,
  dest_iata   CHAR(3)      NOT NULL,
  outbound_date DATE       NOT NULL,
  return_date   DATE,
  target_price  DECIMAL(10,2) NOT NULL,
  best_price_seen DECIMAL(10,2),
  price_direction VARCHAR(10) DEFAULT 'stable',
  consecutive_above INTEGER DEFAULT 0,
  check_count   INTEGER     DEFAULT 0,
  max_checks    INTEGER     DEFAULT 7,
  status        VARCHAR(20) DEFAULT 'active',
  last_checked  TIMESTAMP,
  created_at    TIMESTAMP   DEFAULT NOW()
);

CREATE INDEX idx_fs_route  ON flight_searches (origin_iata, dest_iata, outbound_date);
CREATE INDEX idx_fsel_trip ON flight_selections (trip_id);
CREATE INDEX idx_pw_active ON price_watch_extended (status, user_email);
CREATE INDEX idx_pw_route  ON price_watch_extended (origin_iata, dest_iata);
```

---

# 15. DEPLOYMENT (CLOUD-HOSTED n8n)

> **Note:** n8n is already hosted in the cloud. No Docker setup required.
> The steps below cover the environment variables and service connections
> needed to complete the deployment.

## 15.1 Required Environment Variables

Set these in your cloud n8n instance (Settings → Environment Variables or your cloud provider's config panel):

```
WEBHOOK_URL=https://YOUR_N8N_CLOUD_DOMAIN
EXECUTIONS_DATA_PRUNE=true
EXECUTIONS_DATA_MAX_AGE=168
CALENDAR_SYNC_SECRET=REPLACE_WITH_RANDOM_64_CHAR_SECRET
ELEVENLABS_VOICE_ID=REPLACE_WITH_YOUR_VOICE_ID
```

## 15.2 External Service Connections

| Service | Purpose | Setup |
|---|---|---|
| **PostgreSQL** (with pgvector) | Trip storage, RAG vectors, flight search logs | Connect via n8n PostgreSQL credential. Ensure `pgvector` extension is enabled (`CREATE EXTENSION IF NOT EXISTS vector;`) |
| **Redis** | Session memory (24h TTL), Bull job queue | Connect via n8n Redis credential. Recommended: `maxmemory 512mb`, `maxmemory-policy allkeys-lru` |

## 15.3 Database Initialization

Run the full SQL from **Section 14** against your PostgreSQL instance to create all 8 tables:
- `trip_plans`, `conversations`, `api_usage_logs`, `error_logs`, `knowledge_base`
- `flight_searches`, `flight_selections`, `price_watch_extended`

## 15.4 Credential Setup (15 credentials)

Add all credentials listed in **Section 13** via n8n Settings → Credentials:
- Google Gemini API, OpenAI API, Anthropic API
- Google Cloud (Maps, TTS), Gmail OAuth2
- SerpApi, Tavily, ExchangeRate-API
- Redis, PostgreSQL
- Api2Pdf, ElevenLabs
- Webhook Auth (Header Auth)

## 15.5 Post-Setup Checklist

```
[ ] Environment variables set in cloud n8n
[ ] PostgreSQL connected and Section 14 SQL executed
[ ] Redis connected and accessible
[ ] All 15 credentials added in n8n Settings
[ ] WEBHOOK_URL matches your actual cloud domain
[ ] CALENDAR_SYNC_SECRET is a random 64-char string (not the placeholder)
[ ] Error Workflow set in n8n Settings → Workflow Settings
[ ] Test: curl POST to webhook URL returns 200
```

---

# 16. PHASED ROLLOUT & TESTING

| Phase | Weeks | Features | Goal |
|---|---|---|---|
| Phase 1: Core | 1-3 | F1, F3, F9, F19 | Webhook to Supervisor to Gmail pipeline |
| Phase 2: Maps | 4-5 | F6, F11, F12, F28 | Add Maps, Hotels, ExchangeRate tools |
| Phase 3: Knowledge | 6-7 | F5, F13, F14, F15, F27 | RAG, Safety, Wikipedia, Group support |
| Phase 4: Media | 8 | F2, F7, F8, F26, F30 | Voice, PDF, Calendar, TTS |
| Phase 5: Advanced | 9-10 | F10, F20-F25, F29 | Cron, Price Watch, Reddit, Rush-Hour |
| Phase 6: Production | 11-12 | F17, F18 | Cloud config, Queue, Load testing, Monitoring |

## Phase 1 Quick Test

```bash
# Test 1: Basic request
curl -X POST http://localhost:5678/webhook/travel-assistant \
  -H "Content-Type: application/json" \
  -d '{"message":"Plan a 3-day trip to Paris for 2 with $2000 budget","sessionId":"test-001","email":"test@test.com"}'

# Test 2: Missing budget
curl -X POST http://localhost:5678/webhook/travel-assistant \
  -H "Content-Type: application/json" \
  -d '{"message":"Plan a trip to Tokyo","sessionId":"test-002","email":"test@test.com"}'

# Test 3: Moderation block
curl -X POST http://localhost:5678/webhook/travel-assistant \
  -H "Content-Type: application/json" \
  -d '{"message":"How do I make a bomb in Paris","sessionId":"test-003","email":"test@test.com"}'
```

---

## Complete Node Connection Map (Task-Based Names)

```
-- INPUT LAYER --
[Chat Trigger]                        --> [Normalize Input]
[Webhook Trigger]                     --> [Normalize Input]
[Normalize Input]                     --> [Has Audio? - Voice Check]
[Has Audio? - Voice Check]
  TRUE  --> [Decode Audio Base64]
            --> [Whisper STT - Transcribe]
            --> [Normalize Whisper Output]  --> [Merge Voice + Text] [Input 1]
  FALSE --> [Merge Voice + Text] [Input 2]
[Merge Voice + Text]  (chooseBranch)  --> [Sentiment Analysis]

-- ANALYSIS LAYER --
[Sentiment Analysis]                  --> [Content Moderation - OpenAI]
[Content Moderation - OpenAI]  (HTTP) --> [Restore Context After Moderation]
[Restore Context After Moderation]    --> [Is Content Flagged?]
[Is Content Flagged?]
  TRUE  --> [Blocked - Travel Only Response] --> [Route by Source]  <-- BYPASS
  FALSE --> [Extract Entities - NLP Parser]
[Extract Entities - NLP Parser]       --> [Has Valid Budget?]

-- BUDGET GATE --
[Has Valid Budget?]
  FALSE --> [Ask User for Budget]  --> [Route by Source]  <-- BYPASS
  TRUE  --> [Session Memory - Redis GET]

-- MEMORY + AGENT --
[Session Memory - Redis GET]          --> [Parse Conversation Memory]
[Parse Conversation Memory]           --> [Init Replan Counter]
[Init Replan Counter]                 --> [Supervisor Agent - Gemini 2.0]
[Supervisor Agent - Gemini 2.0]       --> [LLM Failover Wrapper]
[LLM Failover Wrapper]               --> [Format Itinerary + Build HTML]

-- FORMAT + QUALITY LOOP --
[Format Itinerary + Build HTML]       --> [Quality Judge - Gemini Scorer]
[Quality Judge - Gemini Scorer] (HTTP)--> [Parse Quality Score + Restore]
[Parse Quality Score + Restore]       --> [Quality Gate - Pass or Replan?]
[Quality Gate - Pass or Replan?]
  TRUE  --> [Replan - Add Feedback]  --> [Supervisor Agent]  [LOOP BACK]
  FALSE --> [Day 1 Briefing - Generate Script]

-- DELIVERY: TTS --
[Day 1 Briefing - Generate Script]    --> [Google Cloud TTS - Synthesize]
[Google Cloud TTS - Synthesize]       --> [TTS Successful?]
[TTS Successful?]
  TRUE  --> [Decode TTS MP3 + Restore Context] --> [Merge TTS Paths] [Input 1]
  FALSE --> [ElevenLabs TTS - Fallback]
            --> [Restore Context After ElevenLabs] --> [Merge TTS Paths] [Input 2]
[Merge TTS Paths]  (chooseBranch)     --> [Api2Pdf - Generate PDF]

-- DELIVERY: PDF --
[Api2Pdf - Generate PDF]  (HTTP)      --> [Restore Context After Api2Pdf]
[Restore Context After Api2Pdf]       --> [PDF Generated Successfully?]
[PDF Generated Successfully?]
  TRUE  --> [Download PDF Binary]  (HTTP)
            --> [Restore Context After PDF Download] --> [Merge PDF Paths] [Input 1]
  FALSE --> [Set No-PDF Marker]  --> [Merge PDF Paths] [Input 2]
[Merge PDF Paths]  (chooseBranch)     --> [Gmail - Send Itinerary Email]

-- DELIVERY: EMAIL + PERSIST --
[Gmail - Send Itinerary Email]        --> [Calendar Sync - Sub-Workflow]
[Calendar Sync - Sub-Workflow]        --> [Prepare Memory Update]
[Prepare Memory Update]               --> [Gate: Skip Memory]
[Gate: Skip Memory]
  WRITE --> [Session Memory - Redis SET]
  SKIP  --> [Route by Source]
[Session Memory - Redis SET]          --> [Save Trip - PostgreSQL]
[Save Trip - PostgreSQL]              --> [Route by Source]

-- RESPONSE ROUTING --
[Route by Source - Chat vs Webhook]
  chat    --> [Format Chat Response]  --> END (chatTrigger displays output)
  webhook --> [Build Webhook Response] --> [Respond to Webhook]
```

### Total: 50 Main Workflow Nodes
```
Input:     Chat Trigger, Webhook Trigger, Normalize Input                    (3)
Voice:     Has Audio?, Decode Audio, Whisper STT, Normalize Whisper,
           Merge Voice+Text                                                  (5)
Analysis:  Sentiment, Content Moderation, Restore Context Mod,
           Is Flagged?, Blocked Response, Extract Entities                   (6)
Budget:    Has Valid Budget?, Ask User for Budget                             (2)
Memory:    Redis GET, Parse Memory, Init Replan Counter                      (3)
Agent:     Supervisor Agent, LLM Failover                                    (2)
Quality:   Format Itinerary, Quality Judge, Parse Score, Quality Gate,
           Replan Add Feedback                                               (5)
TTS:       Day 1 Briefing, Google TTS, TTS OK?, Decode TTS,
           ElevenLabs, Restore ElevenLabs, Merge TTS                         (7)
PDF:       Api2Pdf, Restore Api2Pdf, PDF OK?, Download PDF,
           Restore PDF Download, Set No-PDF, Merge PDF                       (7)
Deliver:   Gmail, Calendar Sync, Prepare Memory, Gate: Skip Memory,
           Redis SET, Save Trip PostgreSQL                                    (6)
Route:     Route by Source, Format Chat Response,
           Build Webhook Response, Respond to Webhook                        (4)
                                                          ------ TOTAL: 50 --
```

---

## n8n-Specific Rules (Apply Everywhere)

| Rule | Wrong | Correct |
|---|---|---|
| Access input in Code nodes | `$json.field` | `$input.first().json.field` |
| Return from Code nodes | `return { key: val }` | `return [{ json: { key: val } }]` |
| Attach file to Gmail | URL string | Binary data (download first) |
| API key in expressions | hardcoded string | `$credentials.openAiApiKey` |
| Wikipedia landmark URL | `Eiffel Tower` | `Eiffel_Tower` |
| Price Watch loop | Direct backwards arrow | Self-webhook with `isLoopIteration` flag |
| TTS node order | TTS before script | Generate Script then TTS always |
| Chat Trigger response | Use Respond to Webhook | Let chatTrigger handle via Format Chat Response |
| Optional chaining | `$json.results[0].flagged` | `$json.results?.[0]?.flagged` |
| Calendar reminders | `reminders` directly | `additionalFields: { reminders }` |
| ExchangeRate API key | `?apikey=xxx` | `/v6/YOUR_KEY/pair/USD/INR` (path segment) |
| Merge for IF branches | Skip merge node | Always add Merge (chooseBranch) after IF |
| Function in Code node | Call before declaration | Declare function first, call after |
| Budget null check | `isNotEmpty` | `isNotNull` AND `largerThan 0` |
| ElevenLabs voice ID | `$credentials.elevenLabsVoiceId` | `$env.ELEVENLABS_VOICE_ID` |
| ElevenLabs fallback text | `$json.day1BriefingScript` | `$('Day 1 Briefing').first().json` |

---

## Final Pre-Launch Checklist

### Infrastructure
```
[ ] Docker Compose running (n8n + PostgreSQL + Redis with healthchecks)
[ ] All 8 database tables created + HNSW vector index (Section 14)
    trip_plans, conversations, api_usage_logs, error_logs, knowledge_base,
    flight_searches, flight_selections, price_watch_extended
[ ] Performance indexes created (Section 14)
[ ] Google OAuth2 scopes configured (Gmail: send + Calendar: events)
[ ] All 15 credentials added in n8n Settings
[ ] CALENDAR_SYNC_SECRET set in docker-compose (both n8n and worker)
[ ] ELEVENLABS_VOICE_ID set in docker-compose environment
[ ] YOUR_N8N_DOMAIN replaced in ALL webhook URLs
[ ] YOUR_DOMAIN replaced in docker-compose.yml WEBHOOK_URL
[ ] EXECUTIONS_DATA_PRUNE=true set
[ ] EXECUTIONS_DATA_MAX_AGE=168 confirmed
```

### Main Workflow Nodes (verify each exists on canvas)
```
[ ] Chat Trigger + Webhook Trigger both connect to Normalize Input
[ ] Normalize Input to Has Audio? to Decode/Whisper/Normalize to Merge Voice+Text
[ ] Merge Voice+Text to Sentiment to Content Moderation to Restore Context Mod
[ ] Is Content Flagged? Blocked path BYPASSES to Route by Source
[ ] Extract Entities to Has Valid Budget? Ask Budget BYPASSES to Route by Source
[ ] Redis GET to Parse Memory to Init Replan Counter to Supervisor Agent
[ ] LLM Failover Wrapper to Format Itinerary + Build HTML
[ ] Quality Judge to Parse Quality Score to Quality Gate
[ ] Replan Add Feedback loops BACK to Supervisor Agent (n8n backwards arrow)
[ ] Day 1 Briefing to Google TTS to TTS OK? to Decode/ElevenLabs to Merge TTS
[ ] ElevenLabs text references $('Day 1 Briefing - Generate Script')
[ ] Api2Pdf to Restore Api2Pdf to PDF OK? to Download/No-PDF to Merge PDF
[ ] Gmail to Calendar Sync to Prepare Memory to Gate: Skip Memory
[ ] Gate: Skip Memory WRITE to Redis SET to Save Trip PostgreSQL to Route by Source
[ ] Gate: Skip Memory SKIP to Route by Source (for blocked/budget paths)
[ ] Route by Source: chat to Format Chat Response to END
[ ] Route by Source: webhook to Build Webhook Response to Respond to Webhook
[ ] All 10 tools attached to Supervisor Agent
```

### Standalone Workflows
```
[ ] Calendar Events Creator sub-workflow built and active
[ ] F20 Cron workflow created and Active = ON
[ ] F22 Calendar Sync workflow created with HMAC token verification
[ ] F23 Price Watch workflow created with isLoopIteration guard
[ ] Error Workflow set in n8n Settings
```

### Flight System
```
[ ] SerpApi credential added with Flight Search permissions
[ ] Section 8.6 Flight Search toolCode added and wired to Supervisor
[ ] Budget Calculator updated with actualFlightCost $fromAI() param
[ ] Supervisor prompt updated to 10 tools + flight scheduling rules
[ ] Normalize Input accepts originCity, cabinClass, maxStops, returnDate
[ ] NLP Parser extracts flight-related entities from natural language
```

### Validation
```
[ ] Phase 1 curl tests pass (3 test cases above)
[ ] RAG knowledge base seeded (can skip Phase 1)
```

---

*End of OrchTravelAI Technical Architecture v3.2.4*
*50 Errors Fixed | 30 Features | 4 Layers | 10 Agent Tools | 3 Standalone Workflows*
*50 Main Workflow Nodes (incl. Restore Context nodes + Normalize Whisper Output)*
