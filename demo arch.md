# Node-Orchestrated AI System for Agentic Travel Workflow — Technical Blueprint v2.0

**Version:** 2.0 (Updated with F20–F30 Advanced Feature Set)  
**Previous Version:** 1.0 (F1–F19)  
**Last Updated:** April 2026

---

## Changelog from v1.0

| Version | Changes |
|---|---|
| **v2.0** | Added F20–F30: Auto Replanning, Group Expense Splitter, Calendar Sync, Price Watch, Reddit Sentiment Engine, Rush-Hour Optimizer, PDF Export, Wikipedia Cultural Guide, Purchasing Power Index, Last-Mile Transit, Google Cloud TTS Audio Briefing |
| **v1.0** | Initial 19-feature architecture (F1–F19) |

---

## 1. Complete System Architecture

### 1.1 High-Level Overview

The system is a **multi-agent, event-driven AI travel assistant** orchestrated through **n8n workflows** and a **Node.js orchestration core**. It follows the **Supervisor Agent pattern**: a central Orchestrator receives every user request, routes it through a pipeline of safety checks and context retrieval, then delegates tasks to purpose-built specialist AI agents. Each agent operates as an independent n8n sub-workflow with its own LLM context, tools, and guardrails.

The architecture is organized into **four distinct layers**, each with clear responsibilities and well-defined interfaces between them.

### 1.1.1 Complete Feature Summary (F1–F30)

The system now implements **30 features** across original and advanced feature sets:

| Feature ID | Feature Name | Description | Primary Layer(s) | Version |
|---|---|---|---|---|
| **F1** | Multi-Agent Architecture | Specialized AI agents coordinated by n8n orchestrator | Layer 2, Layer 3 | v1.0 |
| **F2** | Voice-Based Travel Assistant | Voice input/output for trip planning | Layer 1 | v1.0 |
| **F3** | Budget-First Planning | Cost-aware itinerary from stated budget | Layer 3 | v1.0 |
| **F4** | Activity-Based Personalization | Builds itineraries around user preferences | Layer 3 | v1.0 |
| **F5** | RAG-Enhanced Recommendations | Vector DB retrieval for grounded recommendations | Layer 3, Layer 4 | v1.0 |
| **F6** | Google Maps Route Visualization | Day-wise routes, travel times, map links | Layer 3, Layer 4 | v1.0 |
| **F7** | Automated Email Itinerary Delivery | Complete day-wise plan sent via Gmail | Layer 3, Layer 4 | v1.0 |
| **F8** | Google Calendar Integration | Calendar events for activities and check-ins | Layer 3, Layer 4 | v1.0 |
| **F9** | Conversational Orchestration via n8n | Intent detection, entity extraction, routing | Layer 2 | v1.0 |
| **F10** | Dynamic Replanning | Auto-updates when weather/preferences change | Layer 3 | v1.0 |
| **F11** | Multi-City and Multi-Day Support | Complex multi-destination itineraries | Layer 3 | v1.0 |
| **F12** | Hotel and Transport Recommendation Engine | Budget/distance/review-based ranking | Layer 3 | v1.0 |
| **F13** | Local Assistance and Nearby Suggestions | Nearby restaurants, ATMs, services | Layer 3, Layer 4 | v1.0 |
| **F14** | Travel Safety and Advisory Checks | Safety score, advisories, emergency contacts | Layer 3 | v1.0 |
| **F15** | Group Travel Support | Multi-traveler budget and preference handling | Layer 2, Layer 3 | v1.0 |
| **F16** | Offline Itinerary Export | PDF for offline access | Layer 2 | v1.0 |
| **F17** | Smart Notifications and Reminders | Calendar reminders, proactive updates | Layer 3 | v1.0 |
| **F18** | Scalable Backend Orchestration | n8n queue mode, Redis, Docker | Layer 2, Layer 4 | v1.0 |
| **F19** | Quick Trip Mode | Instant short/budget trip plans | Layer 2, Layer 3 | v1.0 |
| **F20** | Auto Itinerary Replanning (Cron) | 6-hourly weather/flight disruption check | Scheduled Workflow | **v2.0** |
| **F21** | Group Expense Splitter | "Who Owes Whom" split table | Layer 3 | **v2.0** |
| **F22** | One-Click Google Calendar Sync | Sync all activities to Google Calendar on approval | Layer 3 | **v2.0** |
| **F23** | Flight Price Watch & Email Alert | Background price watcher with Wait Node | Scheduled Workflow | **v2.0** |
| **F24** | Reddit Sentiment Recommender | Filters travel forums for hidden gems vs overrated | Layer 3 | **v2.0** |
| **F25** | Rush-Hour Transit Time Optimizer | Time-specific travel with buffer insertion | Layer 3 | **v2.0** |
| **F26** | PDF Itinerary Export (Api2Pdf) | High-quality PDF attached to email | Layer 2 | **v2.0** |
| **F27** | Wikipedia Cultural Guide | History + etiquette tip per landmark | Layer 3 | **v2.0** |
| **F28** | Purchasing Power Index | Daily survival cost in local vs home currency | Layer 3 | **v2.0** |
| **F29** | Last-Mile Transit Optimizer | Metro/bus route from airport to hotel | Layer 3 | **v2.0** |
| **F30** | Google Cloud TTS Audio Briefing | 45-second MP3 day briefing via Google TTS | Layer 1 | **v2.0** |

---

### 1.2 System Architecture Diagram (4-Layer Design)

#### Top Level — User Entry Points

| Channel | Protocol | Description |
|---|---|---|
| **Web UI** | HTTPS | Browser-based chat interface with text input and voice recording |
| **Mobile App** | REST API | Native mobile client sending JSON payloads via webhook |
| **WhatsApp** | WhatsApp Business API | Conversational messaging via WhatsApp webhook integration |
| **Voice Interface** | WebSocket / REST | Direct voice input via microphone; audio streamed or uploaded as base64 |

All channels converge into **Layer 1 — the Interface Layer**.

---

#### Layer 1 — Interface Layer (v2.0 Extended)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                       LAYER 1 — INTERFACE LAYER (v2.0)                   │
│                                                                           │
│  ┌─────────────────────────────┐                                          │
│  │    Chat / Voice Frontend    │                                          │
│  │                             │                                          │
│  │  ┌───────────────────────┐  │     ┌────────────────────────────────┐   │
│  │  │  Text UI (Chatbox)    │  │     │  STT (Speech-to-Text)          │   │
│  │  │  - Web chat widget    │  │◄───►│  - OpenAI Whisper API          │   │
│  │  │  - WhatsApp webhook   │  │     │  - Gemini Multimodal (v2.0)   │   │
│  │  │  - Mobile REST API    │  │     │  - Multilingual support        │   │
│  │  └───────────────────────┘  │     └────────────────────────────────┘   │
│  │                             │                                          │
│  │  ┌───────────────────────┐  │     ┌────────────────────────────────┐   │
│  │  │  Voice Interface      │  │     │  TTS (Text-to-Speech)          │   │
│  │  │  - Microphone input   │◄─┼────►│  [v2.0 PRIMARY]                │   │
│  │  │  - Speaker output     │  │     │  - Google Cloud TTS (Neural2)  │   │
│  │  │  - Telegram voice     │  │     │  - 45-sec MP3 Day Briefing     │   │
│  │  │    note (v2.0)        │  │     │  [FALLBACK] ElevenLabs         │   │
│  │  └───────────────────────┘  │     │  [FALLBACK-2] OpenAI TTS       │   │
│  └─────────────────────────────┘     └────────────────────────────────┘   │
│                                                                           │
│  [NEW v2.0] Audio Briefing Pipeline:                                      │
│  Day 1 summary text → Google Cloud TTS → MP3 binary → Email attachment   │
│                                       → Telegram voice note (optional)   │
└──────────────────────────────────────────────────────────────────────────┘
```

**Components in detail (v2.0):**

| Component | Technology | Responsibility |
|---|---|---|
| **Text UI (Chatbox)** | n8n Chat Trigger / Webhook node | Receives text messages; renders assistant responses |
| **Voice Interface** | Browser MediaRecorder API / Mobile mic | Captures voice audio; plays back TTS audio |
| **STT Module** | OpenAI Whisper API (`whisper-1`) / Gemini Multimodal | Converts audio binary → transcribed text |
| **TTS Module (Primary)** | Google Cloud TTS (`en-US-Neural2-J`) | Converts Day 1 summary → 45-second MP3 briefing (F30) |
| **TTS Module (Fallback 1)** | ElevenLabs `eleven_multilingual_v2` | Full itinerary voice summary |
| **TTS Module (Fallback 2)** | OpenAI TTS `tts-1` | Last-resort voice output |

---

#### Layer 2 — Orchestration Layer (Core)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                    LAYER 2 — ORCHESTRATION LAYER                          │
│                         Node.js / n8n Orchestrator                        │
│                                                                           │
│  ┌────────────────────┐  ┌──────────────────────────────────────────┐     │
│  │   Request Router   │  │       Workflow Engine                    │     │
│  │                    │  │                                          │     │
│  │  - Webhook handler │  │  - n8n execution engine                  │     │
│  │  - Input merger    │  │  - Sub-workflow dispatcher               │     │
│  │  - Intent router   │  │  - Split-in-Batches agent executor      │     │
│  │  - Channel detect  │  │  - Result aggregator                    │     │
│  └────────┬───────────┘  └──────────────┬───────────────────────────┘     │
│           │                             │                                  │
│  ┌────────▼───────────┐  ┌──────────────▼───────────────────────────┐     │
│  │  Context & Session │  │     Policy & Safety Manager              │     │
│  │     Manager        │  │                                          │     │
│  │  - Redis: last 20  │  │  - Content moderation (OpenAI API)      │     │
│  │    messages (hot)  │  │  - Custom keyword filter                 │     │
│  │  - PostgreSQL:     │  │  - Input length validation               │     │
│  │    full history    │  │  - Rate limiting (Redis counter)         │     │
│  │  - Entity memory   │  │  - Budget guardrails                     │     │
│  └────────────────────┘  └──────────────────────────────────────────┘     │
│                                                                           │
│  [NEW v2.0] Delivery Pipeline Extensions:                                 │
│  ┌─────────────────────────────────────────────────────────────────┐      │
│  │  PDF Export Node (F26) → Api2Pdf HTTP Request → Binary capture  │      │
│  │  → Gmail attachment                                             │      │
│  │                                                                 │      │
│  │  Google Calendar Sync (F22) → Split Out → Google Calendar Node │      │
│  │  → Triggered on user approval webhook                           │      │
│  └─────────────────────────────────────────────────────────────────┘      │
└──────────────────────────────────────────────────────────────────────────┘
```

---

#### Layer 3 — Agent Layer (v2.0 Extended)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         LAYER 3 — AGENT LAYER (v2.0)                         │
│                                                                               │
│  ── ORIGINAL AGENTS (F1–F19) ──────────────────────────────────────────────  │
│  ┌─────────────────────┐  ┌──────────────────┐  ┌────────────────────────┐   │
│  │ Intent & Entity     │  │ Budget Analysis  │  │ Activity Preference    │   │
│  │ Extraction Agent    │  │ Agent            │  │ Agent                  │   │
│  │ + F21 Expense Split │  │ + F28 Purchasing │  │ + F24 Reddit Sentiment │   │
│  │   (v2.0)            │  │   Power (v2.0)   │  │   Tool (v2.0)          │   │
│  └─────────────────────┘  └──────────────────┘  └────────────────────────┘   │
│                                                                               │
│  ┌─────────────────────┐  ┌──────────────────┐  ┌────────────────────────┐   │
│  │ Itinerary Planning  │  │ Hotel & Transport │  │ RAG Retrieval Agent    │   │
│  │ Agent               │  │ Recommendation   │  │ + F27 Wikipedia Tool   │   │
│  │                     │  │ Agent            │  │   (v2.0)               │   │
│  │                     │  │ + F29 Last-Mile  │  │                        │   │
│  │                     │  │   Transit (v2.0) │  │                        │   │
│  └─────────────────────┘  └──────────────────┘  └────────────────────────┘   │
│                                                                               │
│  ┌─────────────────────┐  ┌──────────────────┐  ┌────────────────────────┐   │
│  │ Maps & Routing      │  │ Email & Calendar │  │ Safety & Advisory      │   │
│  │ Agent               │  │ Agent            │  │ Agent                  │   │
│  │ + F25 Rush-Hour     │  │ + F22 One-Click  │  │                        │   │
│  │   Optimizer (v2.0)  │  │   Cal Sync(v2.0) │  │                        │   │
│  │                     │  │ + F26 PDF Export │  │                        │   │
│  └─────────────────────┘  └──────────────────┘  └────────────────────────┘   │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────────────┐    │
│  │                    Replanning / Update Agent                         │    │
│  │  + F20: Cron-triggered (every 6h) for active trips (v2.0)           │    │
│  └──────────────────────────────────────────────────────────────────────┘    │
│                                                                               │
│  ── NEW SUPERVISOR AGENT TOOLS (v2.0) ─────────────────────────────────────  │
│  ┌─────────────────────┐  ┌──────────────────┐  ┌────────────────────────┐   │
│  │ Tavily Reddit        │  │ Wikipedia API    │  │ ExchangeRate-API       │   │
│  │ Search Tool (F24)   │  │ Cultural Guide   │  │ Purchasing Power Tool  │   │
│  │                     │  │ Tool (F27)       │  │ (F28)                  │   │
│  └─────────────────────┘  └──────────────────┘  └────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

#### Layer 4 — Data & External Services Layer (v2.0 Extended)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                  LAYER 4 — DATA & EXTERNAL SERVICES (v2.0)                   │
│                                                                               │
│  ┌──────────────────────────────────────────────────────────────────────┐    │
│  │                      External APIs (v1.0 + v2.0 Additions)           │    │
│  │                                                                      │    │
│  │  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────────┐  │    │
│  │  │  Travel APIs     │ │  Google Maps API  │ │  Email Service API   │  │    │
│  │  │  - Flights       │ │  - Directions     │ │  - Gmail API         │  │    │
│  │  │  - Hotels        │ │  - Places         │ │  - SMTP fallback     │  │    │
│  │  │  - SerpApi [F23] │ │  - Distance Matrix│ │  - SendGrid          │  │    │
│  │  │    Price Watch   │ │  - Geocoding      │ │                      │  │    │
│  │  └──────────────────┘ │  - Static Maps    │ └──────────────────────┘  │    │
│  │                       │  - Transit [F29]  │                           │    │
│  │                       └──────────────────┘                           │    │
│  │                                                                      │    │
│  │  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────────┐  │    │
│  │  │  Calendar API    │ │  Weather API      │ │  Currency APIs        │  │    │
│  │  │  - Google        │ │  - OpenWeatherMap │ │  - ExchangeRate-API  │  │    │
│  │  │    Calendar      │ │  - 5-day forecast │ │    [F28] NEW         │  │    │
│  │  │  - One-Click     │ │  - Rain% check    │ │  - Purchasing Power  │  │    │
│  │  │    Sync [F22]    │ │    [F20] NEW      │ │    Basket            │  │    │
│  │  └──────────────────┘ └──────────────────┘ └──────────────────────┘  │    │
│  │                                                                      │    │
│  │  [NEW v2.0 APIs]                                                     │    │
│  │  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────────┐  │    │
│  │  │  Tavily Search   │ │  Wikipedia REST  │ │  Api2Pdf             │  │    │
│  │  │  - Reddit forum  │ │  - Landmark      │ │  - HTML→PDF [F26]    │  │    │
│  │  │    sentiment     │ │    summaries     │ │  - Binary output     │  │    │
│  │  │    [F24]         │ │  - Cultural tips │ │  - Email attachment  │  │    │
│  │  │                  │ │    [F27]         │ │                      │  │    │
│  │  └──────────────────┘ └──────────────────┘ └──────────────────────┘  │    │
│  │                                                                      │    │
│  │  ┌──────────────────────────────────────────────────────────────┐   │    │
│  │  │  Google Cloud TTS [F30]                                      │   │    │
│  │  │  - Neural2 voices (en-US-Neural2-J)                          │   │    │
│  │  │  - 4M chars/month free tier                                  │   │    │
│  │  │  - MP3 output → email attachment / Telegram voice note       │   │    │
│  │  └──────────────────────────────────────────────────────────────┘   │    │
│  └──────────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

### 1.3 Technology Stack (v2.0)

| Layer | Technology |
|---|---|
| Orchestration | n8n (self-hosted, queue mode) + Node.js |
| Primary LLM | Google Gemini 2.0 Flash |
| Fallback LLM | OpenAI GPT-4o → Claude 3.5 Sonnet → GPT-3.5-turbo |
| Speech-to-Text | OpenAI Whisper API / Gemini Multimodal |
| Text-to-Speech (Primary) | **Google Cloud TTS Neural2** (F30) |
| Text-to-Speech (Fallback) | ElevenLabs `eleven_multilingual_v2` |
| Vector Database | PostgreSQL 16 with pgvector extension |
| Relational Database | PostgreSQL 16 |
| Cache / Memory | Redis 7 |
| Maps & Routing | Google Maps Platform (Directions, Places, Distance Matrix, Geocoding, Static Maps, **Transit mode F29**) |
| Weather | OpenWeatherMap API (used in F20 cron replanning) |
| Hotels | Booking.com RapidAPI / Google Places |
| Flights | SerpApi (also used for F23 Price Watch) |
| Email | Gmail API (via n8n Gmail node) / SMTP / SendGrid |
| Calendar | Google Calendar API (F22 One-Click Sync) |
| Reddit Sentiment | Tavily Search API (F24) |
| Cultural Knowledge | Wikipedia REST API — no auth required (F27) |
| Currency | ExchangeRate-API (F28) |
| PDF Generation | Api2Pdf (free tier) (F26) |
| Audio Delivery | Google Cloud TTS → email attachment / Telegram Bot API |
| Monitoring | n8n execution logs + PostgreSQL metrics table |

---

## 2. Multi-Agent AI Design

### 2.1 The Supervisor Agent Pattern

The Intent & Entity Extraction Agent (also referred to as the Supervisor Agent) is the **single entry point** for all processed user messages. It does NOT perform domain-specific work. In v2.0, it has **9 specialist tools** (up from 6).

**V2.0 Supervisor Tool Registry:**

| # | Tool Name | Type | Feature | Purpose |
|---|---|---|---|---|
| 1 | RAG Knowledge Base Tool | `toolVectorStore` | F5 | PGVector retrieval |
| 2 | Weather Forecast Tool | `toolHttpRequest` | F4, F20 | OpenWeatherMap forecast |
| 3 | Budget Calculator Tool | `toolCode` | F3, F21, F28 | Cost allocation + expense split + purchasing power |
| 4 | Google Maps Routes Tool | `toolHttpRequest` | F6, F25, F29 | Routing + rush-hour + last-mile transit |
| 5 | Hotel Search Tool | `toolHttpRequest` | F12, F13 | Google Places for hotels & nearby |
| 6 | Safety Check Tool | `toolCode` | F14 | Safety score + advisories |
| 7 | **[NEW]** Tavily Reddit Tool | `toolHttpRequest` | F24 | Reddit sentiment — hidden gems vs overrated |
| 8 | **[NEW]** Wikipedia Cultural Tool | `toolHttpRequest` | F27 | Landmark history + cultural etiquette tips |
| 9 | **[NEW]** ExchangeRate Tool | `toolHttpRequest` | F28 | Purchasing power basket calculation |

**Supervisor LLM System Prompt (v2.0 — abbreviated):**

```
You are the Supervisor Agent of an AI travel planning system.
Your role is to:
1. Classify user intent into: NEW_TRIP, MODIFY_TRIP, QUESTION, FEEDBACK, GREETING
2. Extract entities: {destination, dates, budget, currency, group_size, travel_style,
   activities, dietary_preferences, targetFlightPrice (if mentioned)}
3. Determine which specialist tools to invoke
4. For every major landmark or attraction, call the Wikipedia Cultural Tool to fetch
   history and cultural etiquette tips
5. If the user mentions hidden gems, local spots, or avoiding tourist traps,
   call the Tavily Reddit Tool
6. Always call the ExchangeRate Tool to include a Purchasing Power section
7. Call the Google Maps Routes Tool with exact departure_time for each activity
   to detect rush-hour transit times > 45 minutes
8. Return a complete structured itinerary JSON

You NEVER generate travel recommendations without tool data. You ALWAYS delegate.
```

---

### 2.2 Agent Specifications (v2.0 Updates)

#### 2.2.1 Budget Analysis Agent (v2.0 — Extended)

**New in v2.0:**
- **F21 Group Expense Splitter** — generates "Who Owes Whom" table when `groupSize > 1` and `tripStatus = 'completed'`
- **F28 Purchasing Power** — calls ExchangeRate-API to compute daily survival cost basket

**Updated Budget Calculator Tool (Code Node):**

```javascript
const input = $json;
const totalBudget = input.budget;
const days = input.days;
const groupSize = input.group_size || 1;

// ── PHASE 1: Budget Allocation ──────────────────────────────────
const allocations = {
  accommodation: 0.35,
  food: 0.20,
  transport: 0.15,
  activities: 0.20,
  miscellaneous: 0.10
};

if (input.travel_style === 'luxury') {
  allocations.accommodation = 0.45;
  allocations.food = 0.20;
  allocations.activities = 0.15;
} else if (input.travel_style === 'budget') {
  allocations.accommodation = 0.25;
  allocations.food = 0.25;
  allocations.activities = 0.25;
}

const budgetBreakdown = {};
for (const [category, pct] of Object.entries(allocations)) {
  budgetBreakdown[category] = {
    total: Math.round(totalBudget * pct),
    perDay: Math.round((totalBudget * pct) / days),
    perPersonPerDay: Math.round((totalBudget * pct) / days / groupSize)
  };
}

// ── PHASE 2: Feasibility Check ──────────────────────────────────
const estimatedTotal = Object.values(budgetBreakdown)
  .reduce((s, c) => s + c.total, 0);
const budgetUtilization = estimatedTotal / totalBudget;

// ── PHASE 3 [F21 NEW]: Group Expense Splitter ────────────────────
let splittingLogic = null;
if (groupSize > 1 && input.sharedCosts && input.sharedCosts.length > 0) {
  const totalShared = input.sharedCosts
    .reduce((s, e) => s + e.amount, 0);
  const equalShare = Math.round(totalShared / groupSize);

  splittingLogic = {
    totalSharedCosts: totalShared,
    perPersonShare: equalShare,
    breakdown: input.sharedCosts.map(e => ({
      item: e.name,
      total: e.amount,
      perPerson: Math.round(e.amount / groupSize)
    })),
    settlementTable: (input.participants || []).map(p => ({
      person: p.name,
      paid: p.amountPaid || 0,
      owes: Math.max(0, equalShare - (p.amountPaid || 0)),
      isOwed: Math.max(0, (p.amountPaid || 0) - equalShare)
    })),
    summaryNote: `Each person's share: ${equalShare} ${input.currency}. ` +
      `Settle via UPI/bank transfer.`
  };
}

// ── PHASE 4 [F28 NEW]: Purchasing Power Basket ──────────────────
let purchasingPower = null;
if (input.exchangeRate && input.destinationCurrency) {
  const rate = input.exchangeRate;
  const basket = {
    coffee: 2.50, mealMidRange: 15.00,
    busTicket: 1.50, beerLocal: 3.00, waterBottle: 0.50
  };
  const localBasket = {};
  for (const [item, usdPrice] of Object.entries(basket)) {
    localBasket[item] = {
      usd: usdPrice,
      local: Math.round(usdPrice * rate * 100) / 100,
      currency: input.destinationCurrency
    };
  }
  purchasingPower = {
    basket: localBasket,
    dailySurvivalCost: {
      budget: Math.round(
        (localBasket.coffee.local +
         localBasket.mealMidRange.local * 2 +
         localBasket.busTicket.local) * 100
      ) / 100,
      currency: input.destinationCurrency
    },
    exchangeRate: rate,
    note: `1 USD = ${rate} ${input.destinationCurrency}`
  };
}

return {
  budgetBreakdown,
  totalBudget,
  estimatedTotal,
  budgetUtilization,
  alert: budgetUtilization > 0.95
    ? 'WARNING: Spending is projected to exceed 95% of budget'
    : null,
  feasible: budgetUtilization <= 1.0,
  splittingLogic,      // F21
  purchasingPower      // F28
};
```

---

#### 2.2.2 Maps & Routing Agent (v2.0 — Extended with F25, F29)

**New in v2.0:**
- **F25 Rush-Hour Transit Optimizer** — adds `departure_time` to Distance Matrix calls; inserts transit buffers if travel > 45 min
- **F29 Last-Mile Transit** — uses Google Maps Directions `transit` mode for airport-to-hotel segments

**Rush-Hour Distance Matrix Request (F25):**
```javascript
// Included in Google Maps Routes Tool HTTP Request node
const activityUnixTime = Math.floor(
  new Date(activity.startTime).getTime() / 1000
);

const url = `https://maps.googleapis.com/maps/api/distancematrix/json` +
  `?origins=${encodeURIComponent(origin)}` +
  `&destinations=${encodeURIComponent(destination)}` +
  `&departure_time=${activityUnixTime}` +  // ← Time-specific
  `&traffic_model=best_guess` +
  `&key=${GOOGLE_MAPS_API_KEY}`;
```

**Transit Buffer Insertion Code Node (F25):**
```javascript
const durationInTraffic = 
  $json.rows[0].elements[0].duration_in_traffic?.value / 60 || 
  $json.rows[0].elements[0].duration.value / 60;

const RUSH_HOUR_THRESHOLD = 45; // minutes

if (durationInTraffic > RUSH_HOUR_THRESHOLD) {
  return {
    needsBuffer: true,
    travelMinutes: Math.ceil(durationInTraffic),
    transitBuffer: {
      name: "🚗 Transit Buffer",
      type: "transit",
      durationMin: Math.ceil(durationInTraffic),
      note: `Rush-hour travel: ${Math.ceil(durationInTraffic)} min. ` +
            `Consider eating near Activity A to avoid commute.`,
      alternatives: [{
        type: "restaurant_near_origin",
        suggestion: `Find lunch near ${origin} to skip rush-hour travel`
      }]
    }
  };
}
return { needsBuffer: false };
```

**Last-Mile Transit (F29) — Airport Transfer Code Node:**
```javascript
const isAirportTransfer = 
  origin.toLowerCase().includes('airport') ||
  origin.toLowerCase().includes('terminal');

if (isAirportTransfer) {
  const url = `https://maps.googleapis.com/maps/api/directions/json` +
    `?origin=${encodeURIComponent(origin)}` +
    `&destination=${encodeURIComponent(hotelAddress)}` +
    `&mode=transit` +
    `&transit_mode=bus|subway` +
    `&key=${GOOGLE_MAPS_API_KEY}`;

  // Parse transit steps from API response
  const steps = response.routes[0].legs[0].steps
    .filter(s => s.travel_mode === 'TRANSIT');

  const transitSummary = steps.map(s => ({
    line: s.transit_details.line.short_name,
    vehicle: s.transit_details.line.vehicle.type,
    stops: s.transit_details.num_stops,
    departStop: s.transit_details.departure_stop.name,
    arriveStop: s.transit_details.arrival_stop.name,
    duration: s.duration.text
  }));

  return {
    mode: 'public_transit',
    transitSummary,
    totalDuration: response.routes[0].legs[0].duration.text,
    totalDistance: response.routes[0].legs[0].distance.text,
    walkingSegments: steps
      .filter(s => s.travel_mode === 'WALKING')
      .map(s => ({ distance: s.distance.text, duration: s.duration.text })),
    displayText: transitSummary.map(s =>
      `Take ${s.vehicle} ${s.line}: ` +
      `${s.departStop} → ${s.arriveStop} (${s.stops} stops, ${s.duration})`
    ).join('\n')
  };
}
```

---

#### 2.2.3 RAG Retrieval Agent (v2.0 — Extended with F27 Wikipedia Tool)

**New in v2.0:**
- **F27 Cultural Etiquette & History Summarizer** — Wikipedia REST API tool with no-auth scraping

**Wikipedia Cultural Guide Tool (HTTP Request Tool):**

```
Tool Type: toolHttpRequest
Tool Name: Wikipedia Cultural Guide
Tool Description: "Fetch a brief history and cultural etiquette tip for any 
  landmark or city. Call this for each major attraction in the itinerary.
  Returns summary (300 chars), thumbnail URL, and one cultural tip."

URL: https://en.wikipedia.org/api/rest_v1/page/summary/{location_name}
Method: GET
URL Parameter location_name: {{ $fromAI('locationName', 'The place or landmark name') }}
Headers:
  User-Agent: AiTravelPlanner/1.0 (ateeq@example.com)
  Accept: application/json
```

**Cultural Guide Post-Processor Code Node (F27):**
```javascript
const wiki = $json;

// Extract cultural tip from article extract
function extractCulturalTip(text) {
  if (!text) return null;
  const tips = [
    { pattern: /remove\s+(?:your\s+)?shoes/i,
      tip: '👟 Remove shoes before entering' },
    { pattern: /dress\s+(?:code|modestly|conservatively)/i,
      tip: '👗 Dress modestly — cover shoulders and knees' },
    { pattern: /no\s+photography/i,
      tip: '📸 Photography may be restricted inside' },
    { pattern: /women\s+(?:must|should|are\s+required)/i,
      tip: '🧕 Women should follow local dress guidelines' },
    { pattern: /sacred\s+site|holy\s+place/i,
      tip: '🙏 This is a sacred site — speak quietly and be respectful' },
    { pattern: /cover\s+(?:your\s+)?head/i,
      tip: '🎩 Head covering required for entry' }
  ];
  for (const { pattern, tip } of tips) {
    if (pattern.test(text)) return tip;
  }
  return null;
}

return {
  landmark: wiki.title,
  summary: wiki.extract
    ? wiki.extract.slice(0, 350) + (wiki.extract.length > 350 ? '...' : '')
    : 'No summary available.',
  thumbnail: wiki.thumbnail?.source || null,
  culturalTip: extractCulturalTip(wiki.extract),
  wikiUrl: wiki.content_urls?.desktop?.page || null,
  coordinates: wiki.coordinates || null
};
```

---

#### 2.2.4 Email & Calendar Agent (v2.0 — Extended with F22, F26)

**New in v2.0:**
- **F22 One-Click Google Calendar Sync** — re-enables the disabled Calendar node; triggered by user approval webhook
- **F26 PDF Itinerary Export** — adds Api2Pdf node to the delivery pipeline; attaches PDF to Gmail

**Updated Email Agent Sub-Workflow (with PDF, Expense Split, Purchasing Power):**

```
Node E1: OpenAI / Gemini — Generate HTML Email Template
  Input: Full itinerary JSON (now includes splittingLogic, purchasingPower, localGuide, transitSummary)
  
Node E2: Static Map Generation (per day)
  GET maps.googleapis.com/maps/api/staticmap?...

[NEW v2.0] Node E2b: Cultural Guide Integration
  → If localGuide exists per activity: append Wikipedia summary + cultural tip to day section

[NEW v2.0] Node E2c: Purchasing Power Section
  → If purchasingPower exists: append "Daily Cost of Living" table to email

[NEW v2.0] Node E2d: Group Expense Split Section
  → If splittingLogic exists: append "💰 Who Owes Whom" HTML table to email

[NEW v2.0] Node E3: PDF Generation — HTTP Request to Api2Pdf
  Method: POST
  URL: https://v2.api2pdf.com/chrome/html
  Headers: { Authorization: {{ $credentials.api2pdfKey }} }
  Body: {
    "html": "{{ $json.itineraryHtml }}",
    "inlinePdf": false,
    "fileName": "{{ $json.destination }}_Itinerary.pdf",
    "options": {
      "printBackground": true,
      "marginTop": "10mm",
      "marginBottom": "10mm",
      "landscape": false
    }
  }
  Returns: { FileUrl: "https://files.api2pdf.com/..." }
  continueOnFail: true

Node E4: Gmail Node
  To: user email
  Subject: "Your {{ destination }} Itinerary — {{ days }} Days 🌴 (PDF Attached)"
  HTML Body: E1 output
  Attachments: [{ name: "Itinerary.pdf", url: E3.FileUrl }]
```

**One-Click Calendar Sync Sub-Workflow (F22):**

```
Trigger: Webhook → POST /calendar-sync
  Body: { tripId, userEmail, sessionId }
  ↓
PostgreSQL: Fetch itinerary by tripId
  ↓
Prepare Calendar Events (Code Node C1) — same as v1.0 + reminders added
  ↓
Split Out Node: Iterate through events array
  ↓
Delay Node: 200ms between calls
  ↓
Google Calendar Node (CREATE EVENT)
  Calendar: User's travel calendar
  Fields: summary, description, location, start, end, reminders
  ↓
Respond to Webhook: { created: N, status: "success" }
```

**Event Formatter Code Node C1 (v2.0 — adds reminders):**
```javascript
const itinerary = $json.itinerary;
const events = [];

for (const day of itinerary.days) {
  for (const activity of day.activities) {
    events.push({
      summary: `${activity.name} — ${itinerary.destination}`,
      description: [
        activity.description,
        `Cost: ${activity.cost} ${itinerary.currency}`,
        `Address: ${activity.address}`,
        activity.localGuide?.culturalTip
          ? `⚠️ ${activity.localGuide.culturalTip}` : '',  // F27
        activity.googleMapsLink ? `Maps: ${activity.googleMapsLink}` : ''
      ].filter(Boolean).join('\n'),
      location: activity.address,
      start: { dateTime: activity.startTime, timeZone: itinerary.timezone },
      end: { dateTime: activity.endTime, timeZone: itinerary.timezone },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 30 },
          { method: 'email', minutes: 60 }
        ]
      }
    });
  }

  // Hotel check-in event
  if (day.hotel) {
    events.push({
      summary: `🏨 Check-in: ${day.hotel.name}`,
      description: `Hotel: ${day.hotel.name}\nAddress: ${day.hotel.address}\nBooking: ${day.hotel.bookingLink}`,
      location: day.hotel.address,
      start: { dateTime: `${day.date}T15:00:00`, timeZone: itinerary.timezone },
      end: { dateTime: `${day.date}T16:00:00`, timeZone: itinerary.timezone },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 60 },
          { method: 'email', minutes: 1440 } // Day before
        ]
      }
    });
  }

  // Last-mile transit event (F29)
  if (day.lastMileTransit) {
    events.push({
      summary: `🚇 Airport Transfer: ${day.lastMileTransit.mode}`,
      description: day.lastMileTransit.displayText,
      start: { dateTime: day.lastMileTransit.departureTime, timeZone: itinerary.timezone },
      end: { dateTime: day.lastMileTransit.arrivalTime, timeZone: itinerary.timezone },
      reminders: {
        useDefault: false,
        overrides: [{ method: 'popup', minutes: 45 }]
      }
    });
  }
}

return events.map(e => ({ json: e }));
```

---

#### 2.2.5 Replanning / Update Agent (v2.0 — Extended with F20)

**New in v2.0:**
- **F20 Automatic Cron-Based Replanning** — scheduled workflow runs every 6 hours for active trips

> This is now a **separate standalone n8n workflow** in addition to the reactive replanning in F10.

---

## 3. n8n Workflow Design

### 3.1 Workflow Hierarchy (v2.0)

```
Tier 1: Main Orchestration Workflow (chat/webhook entry point)
  ├── Chat Trigger / Webhook (entry point)
  ├── Voice Processing Pipeline (STT → Sentiment)
  ├── Content Moderation Gate
  ├── Entity Pre-Extraction (budget, group size, quick trip, price watch intent)
  ├── Supervisor Agent (9 tools)
  └── Delivery Pipeline (TTS → PDF → Email → Calendar → Webhook Response)

Tier 2: Standalone Scheduled Workflows (v2.0 NEW)
  ├── [F20] Auto Replanning Workflow — Cron every 6h
  └── [F23] Price Watch Workflow — Webhook trigger + 24h Wait Node loop

Tier 3: Agent Tools (connected to Supervisor)
  ├── RAG Knowledge Base Tool → PGVector
  ├── Weather Forecast Tool → OpenWeatherMap
  ├── Budget Calculator Tool → Code (F21 expense split, F28 purchasing power)
  ├── Google Maps Routes Tool → Directions, Distance Matrix (F25 rush-hour, F29 transit)
  ├── Hotel Search Tool → Google Places
  ├── Safety Check Tool → Code
  ├── [NEW F24] Tavily Reddit Tool → Tavily Search API
  ├── [NEW F27] Wikipedia Cultural Tool → Wikipedia REST API
  └── [NEW F28] ExchangeRate Tool → ExchangeRate-API

Tier 4: Knowledge Ingestion Sub-Pipeline
  └── Webhook → Prepare → Embed (Gemini) → PGVector Store → Response
```

---

### 3.2 Main Orchestration Workflow — Full Node-by-Node (v2.0)

**Node 1: Chat Trigger**
- **Type:** `@n8n/n8n-nodes-langchain.chatTrigger`
- **Output:** `{ chatInput, sessionId }`
- **Connections:** → Merge Node

---

**Node 2: Webhook**
- **Type:** `n8n-nodes-base.webhook`
- **Path:** `/travel-assistant`
- **Method:** POST
- **Expected Body (v2.0):**
```json
{
  "message": "Plan a 5-day trip to Bali",
  "sessionId": "user-abc-123",
  "audioBase64": null,
  "email": "user@example.com",
  "telegramChatId": null,
  "targetFlightPrice": null
}
```
- **Connections:** → Merge Node

---

**Node 3: Merge Node**
- Normalizes Chat Trigger and Webhook inputs into unified format
- **Connections:** → Voice Detection IF Node

---

**Node 4: Voice Detection IF**
- **Condition:** `{{ $json.audioBase64 }}` is not empty
- True → Whisper STT Node
- False → Content Moderation Node

---

**Node 5: Whisper STT Node**
- **URL:** `https://api.openai.com/v1/audio/transcriptions`
- **Model:** `whisper-1`
- **Connections:** → Sentiment Analysis Code Node → Content Moderation

---

**Node 6: Sentiment Analysis Code Node**
- Keyword frustration/positive detection
- Outputs: `{ sentiment, frustrationScore, requiresEmpathy }`

---

**Node 7: Content Moderation Node**
- OpenAI Moderation API
- **Connections:** → Moderation IF Node

---

**Node 8: Moderation IF Node**
- True (flagged) → Blocked Response Set Node
- False → Entity Pre-Extraction Node

---

**Node 8b: Entity Pre-Extraction Code Node (v2.0 Updated)**
- **Type:** `n8n-nodes-base.code`
- **Purpose:** Extracts structured entities before passing to Supervisor
- **Code:**
```javascript
const text = $json.message || $json.chatInput || '';

// Basic entity extraction
const budgetMatch = text.match(/[\$₹€£]?\s*([\d,]+)/);
const daysMatch = text.match(/(\d+)\s*(?:day|night)/i);
const groupMatch = text.match(/(\d+)\s*(?:people|persons|pax|of us)/i);
const cities = text.match(/(?:to|visit|explore)\s+([A-Z][a-zA-Z\s,]+?)(?:\s+for|\s+with|\s+budget|$)/)?.[1]
  ?.split(/,\s*|\s+and\s+/) || [];

// [v2.0 NEW] Price watch intent detection
const priceWatchIntent = /price\s*alert|watch\s*price|notify.*cheap|price\s*drop/i.test(text);

// [v2.0 NEW] Quick trip detection
const isQuickTrip = (daysMatch && parseInt(daysMatch[1]) <= 3) ||
  /quick|weekend|short\s*trip/i.test(text);

// [v2.0 NEW] Group detection for expense split
const groupSize = groupMatch ? parseInt(groupMatch[1]) : 1;

return {
  ...$json,
  extractedEntities: {
    budget: budgetMatch ? parseInt(budgetMatch[1].replace(',', '')) : null,
    days: daysMatch ? parseInt(daysMatch[1]) : null,
    destinations: cities.length > 0 ? cities.map(c => c.trim()) : [],
    groupSize,
    priceWatchIntent,
    isQuickTrip,
    requiresExpenseSplit: groupSize > 1
  }
};
```
- **Connections:** → Budget Provided? IF Node

---

**Node 9: Budget Provided? IF Node**
- Condition: `extractedEntities.budget` is not null
- False → Request Budget Set Node (prompt user)
- True → Memory Retrieval Node

---

**Node 10: Memory Retrieval Node**
- Redis GET: `travel:session:{sessionId}`
- **Connections:** → Supervisor Agent Node

---

**Node 11: Supervisor Agent — Gemini Node**
- **Type:** `@n8n/n8n-nodes-langchain.agent`
- **LLM:** `lmChatGoogleGemini` (gemini-2.0-flash)
- **Memory:** Window Buffer Memory (20 messages)
- **Tools:** 9 tools (see Section 2.1)
- **Max Iterations:** 25 (increased from 20 for new tools)
- **Connections:** → Format Response Node

---

**Node 12: Format Response Code Node**
- Parses Supervisor output into structured itinerary JSON
- Sets: `itinerary`, `itineraryHtml`, `voiceSummaryText`, `day1BriefingScript`

---

**Node 13: Quality Judge — Gemini Node**
- Evaluates itinerary on 6 criteria (budget, completeness, weather, safety, maps, v2.0: cultural guide coverage)
- Score < 7 → Trigger Replanning → loop back to Supervisor

---

**Node 14: Quality Pass? IF Node**
- True → Delivery Pipeline
- False → Trigger Replanning Set Node → Node 11

---

### 3.3 Delivery Pipeline (v2.0 — Full Node List)

**Node 15: Generate Maps Links — Code Node**
- Generates clickable Google Maps URLs for all days

---

**[NEW v2.0] Node 16: Google Cloud TTS — HTTP Request (F30)**
- **Type:** `n8n-nodes-base.httpRequest`
- **Purpose:** Generate 45-second MP3 audio briefing for Day 1
- **URL:** `https://texttospeech.googleapis.com/v1/text:synthesize`
- **Method:** POST
- **Headers:** `Authorization: Bearer {{ $credentials.googleCloudToken }}`
- **Body:**
```json
{
  "input": { "text": "{{ $json.day1BriefingScript }}" },
  "voice": {
    "languageCode": "en-US",
    "name": "en-US-Neural2-J",
    "ssmlGender": "MALE"
  },
  "audioConfig": {
    "audioEncoding": "MP3",
    "speakingRate": 0.9,
    "pitch": 0
  }
}
```
- **Returns:** `{ audioContent: "base64_mp3" }`
- `continueOnFail: true` → Fallback to ElevenLabs if fails

---

**Node 16b: TTS Fallback IF Node**
- Condition: Google Cloud TTS returned error
- True → ElevenLabs HTTP Request (existing)
- False → use Google Cloud TTS audioContent

---

**Node 17: Day 1 Briefing Script — Code Node**
```javascript
const itinerary = $json.itinerary;
const day1 = itinerary.days[0];
const weather = day1.weather;
const activities = day1.activities;
const hotel = day1.hotel;

// ~100 words = ~45 seconds at 0.9x speed
const script = 
  `Good ${getTimeOfDay()}! Here's your Day 1 briefing for ${itinerary.destination}. ` +
  `Today's weather: ${weather.condition}, ${weather.tempC} degrees Celsius. ` +
  (weather.rain ? 'Carry an umbrella. ' : 'Great weather for outdoor activities. ') +
  `Your first activity is ${activities[0]?.name} at ${formatTime(activities[0]?.startTime)}. ` +
  (day1.meals?.lunch ? `For lunch, we recommend ${day1.meals.lunch.restaurant}. ` : '') +
  `Your hotel is ${hotel?.name}. Check-in is at 3 PM. ` +
  `Total estimated spend today: ${itinerary.currency} ${day1.dailyCost}. ` +
  `Have a wonderful trip!`;

return { ...$json, day1BriefingScript: script };

function getTimeOfDay() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
function formatTime(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleTimeString('en-US',
    { hour: '2-digit', minute: '2-digit', hour12: true });
}
```

---

**[NEW v2.0] Node 18: PDF Generation — HTTP Request (F26)**
- **URL:** `https://v2.api2pdf.com/chrome/html`
- **Method:** POST
- **Body:**
```json
{
  "html": "{{ $json.itineraryHtml }}",
  "inlinePdf": false,
  "fileName": "{{ $json.itinerary.destination }}_Itinerary.pdf",
  "options": {
    "printBackground": true,
    "marginTop": "10mm",
    "marginBottom": "10mm"
  }
}
```
- **Returns:** `{ FileUrl: "https://files.api2pdf.com/..." }`
- `continueOnFail: true`

---

**Node 19: Email Agent — Execute Workflow**
- Sends HTML email with:
  - Day-by-day itinerary
  - Budget summary
  - Purchasing Power section (F28)
  - Cultural tips per landmark (F27)
  - Group Expense Split table (F21, if applicable)
  - Static map images
  - PDF attachment (F26, if available)
  - MP3 audio briefing attachment (F30)

---

**Node 20: Calendar Agent — Execute Workflow (F22 enabled)**
- Creates all calendar events with reminders
- Now enabled by default in v2.0

---

**[NEW v2.0] Node 20b: Telegram Voice Note — HTTP Request (F30 Optional)**
- **Condition:** `$json.telegramChatId` is not null
- **URL:** `https://api.telegram.org/bot{TOKEN}/sendVoice`
- **Method:** POST (multipart)
- **Body:** `{ chat_id, voice: mp3Binary, caption: "Your Day 1 Travel Briefing! 🎙️" }`

---

**Node 21: Memory Update — Code Node**
- Saves conversation turn to Redis and PostgreSQL
- **Connections:** → Logging Node → Respond to Webhook

---

**Node 22: Respond to Webhook (v2.0)**
```json
{
  "status": "success",
  "itinerary": { "...": "..." },
  "voiceSummary": "base64_mp3_audio",
  "pdfUrl": "https://files.api2pdf.com/...",
  "confidenceScore": 85,
  "emailSent": true,
  "calendarEventsCreated": 14,
  "purchasingPower": { "dailySurvivalCost": { "...": "..." } },
  "localInsights": { "hiddenGems": [], "overrated": [] },
  "priceWatchActivated": false
}
```

---

## 4. New Standalone Workflows (v2.0)

### 4.1 F20 — Automatic Replanning Workflow (Cron-Based)

**Activation:** Set this workflow to **Active = ON** in n8n separately.

```
┌──────────────────────────────────────────────────────────────────────────┐
│         F20 — AUTOMATIC REPLANNING WORKFLOW (Separate n8n Workflow)      │
│                                                                          │
│  Cron Trigger: 0 */6 * * * (every 6 hours)                              │
│     ↓                                                                    │
│  PostgreSQL: SELECT * FROM trip_plans                                    │
│    WHERE status='confirmed'                                              │
│    AND start_date BETWEEN NOW() AND NOW() + INTERVAL '7 days'           │
│     ↓                                                                    │
│  Split In Batches (batch size: 1) — process each active trip             │
│     ↓                                                                    │
│  FOR EACH TRIP:                                                          │
│  ┌── HTTP Request: OpenWeatherMap forecast for destination               │
│  │   URL: api.openweathermap.org/data/2.5/forecast?q={city}&cnt=40      │
│  │                                                                      │
│  ├── HTTP Request: SerpApi flight status (if flight in itinerary)       │
│  │   URL: serpapi.com/search?engine=google_flights&...                  │
│  │                                                                      │
│  └── Code Node: Disruption Detector                                     │
│        → Check rain probability > 80% for outdoor activity days         │
│        → Check flight delay > 2 hours                                   │
│        → Returns: { needsReplan, disruptions[], flightDelayed }         │
│     ↓                                                                    │
│  IF: needsReplan OR flightDelayed?                                       │
│  ├── TRUE:                                                               │
│  │   Execute Workflow: Supervisor Agent (re-run with modification)       │
│  │   Context: "Replan Day X: rain 85%. Swap outdoor trek for indoor."  │
│  │     ↓                                                                │
│  │   Email Agent: "Your itinerary for {city} has been updated"         │
│  │   Body: Original plan vs Updated plan comparison                     │
│  │                                                                      │
│  └── FALSE:                                                             │
│      Set Node: { status: "no_disruption" }                              │
│      PostgreSQL: UPDATE trip_plans SET last_checked = NOW()             │
└──────────────────────────────────────────────────────────────────────────┘
```

**Disruption Detector Code Node:**
```javascript
const forecast = $json.weatherData.list;
const itinerary = $json.currentItinerary;
const RAIN_THRESHOLD = 80; // percent probability of precipitation

const disruptions = [];

for (const day of itinerary.days) {
  const dayForecastSlots = forecast.filter(f =>
    f.dt_txt.startsWith(day.date)
  );

  const maxRainPct = Math.max(
    ...dayForecastSlots.map(f => Math.round((f.pop || 0) * 100))
  );

  const outdoorActivities = day.activities.filter(a =>
    ['nature', 'adventure', 'trekking', 'beach',
     'hiking', 'outdoor', 'water sport'].includes(a.type)
  );

  if (maxRainPct > RAIN_THRESHOLD && outdoorActivities.length > 0) {
    disruptions.push({
      day: day.date,
      dayNumber: day.dayNumber,
      reason: `Heavy rain forecast (${maxRainPct}% probability)`,
      affectedActivities: outdoorActivities.map(a => a.name),
      replacementSuggestion: 'Swap for museum, indoor workshop, or cultural site'
    });
  }
}

// Flight delay check
const flightDelayed = $json.flightStatus?.delay > 120; // > 2 hours

return {
  needsReplan: disruptions.length > 0,
  flightDelayed,
  disruptions,
  tripId: itinerary.tripId,
  userEmail: itinerary.userEmail
};
```

---

### 4.2 F23 — Flight Price Watch Workflow (Wait Node)

**Activation:** Triggered via webhook from frontend "Watch Price" button.

```
┌──────────────────────────────────────────────────────────────────────────┐
│         F23 — PRICE WATCH WORKFLOW (Separate n8n Workflow)               │
│                                                                          │
│  Webhook Trigger: POST /price-watch                                      │
│  Body: { flightQuery, targetPrice, userEmail, sessionId }               │
│     ↓                                                                    │
│  Set Node: Initialize watcher state                                      │
│  {                                                                       │
│    flightQuery, targetPrice, userEmail,                                  │
│    checkCount: 0, maxChecks: 14,   ← Max 2 weeks                        │
│    watchStarted: new Date().toISOString()                                │
│  }                                                                       │
│     ↓                                                                    │
│  ┌── LOOP START ────────────────────────────────────┐                   │
│  │  Wait Node: 24 hours                             │                   │
│  │  (n8n pauses workflow — no worker consumed)      │                   │
│  │     ↓                                            │                   │
│  │  HTTP Request: SerpApi Google Flights Search     │                   │
│  │  URL: serpapi.com/search                         │                   │
│  │  Params: {                                       │                   │
│  │    engine: "google_flights",                     │                   │
│  │    departure_id: "{origin_airport}",             │                   │
│  │    arrival_id: "{dest_airport}",                 │                   │
│  │    outbound_date: "{date}",                      │                   │
│  │    currency: "USD"                               │                   │
│  │  }                                               │                   │
│  │     ↓                                            │                   │
│  │  Code Node: Price Checker                        │                   │
│  │  const currentPrice = result.best_flights[0]     │                   │
│  │    ?.price || Infinity;                          │                   │
│  │  const priceHit = currentPrice <= targetPrice;   │                   │
│  │  const expired = checkCount >= maxChecks;        │                   │
│  │  return { priceHit, expired,                     │                   │
│  │    currentPrice, checkCount: checkCount + 1 }    │                   │
│  │     ↓                                            │                   │
│  │  IF: priceHit OR expired?                        │                   │
│  │  ├── TRUE → EXIT LOOP                            │                   │
│  │  └── FALSE → back to Wait Node (24h)             │                   │
│  └──────────────────────────────────────────────────┘                   │
│     ↓                                                                    │
│  IF: priceHit?                                                           │
│  ├── TRUE: Gmail Node → "✈️ Price Alert!"                               │
│  │   Subject: "Price Drop Alert: {route} is now ${currentPrice}!"       │
│  │   Body: Current price, savings vs target, booking link               │
│  └── FALSE (expired): Gmail Node → "Price Watch Expired"                │
│       Body: "We watched for 14 days. Best price found: ${bestPrice}"    │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 5. New Supervisor Agent Tools (v2.0)

### 5.1 F24 — Tavily Reddit Sentiment Tool

**Tool Config:**
```
Type: toolHttpRequest
Name: Tavily Reddit Search
Description: "Search Reddit travel forums to find authentic local spots 
  (hidden gems) and touristic places that locals consider overrated. 
  Use this when user asks about local tips, hidden gems, or what to avoid.
  Always run TWO queries: one for 'hidden gems' and one for 'overrated'."

URL: https://api.tavily.com/search
Method: POST
Authentication: API Key in body
Body:
{
  "api_key": "{{ $credentials.tavilyApiKey }}",
  "query": "{{ $fromAI('query', 'The Reddit search query') }}",
  "search_depth": "advanced",
  "include_domains": ["reddit.com"],
  "max_results": 5
}
```

**Reddit Sentiment Processing Code Node (F24):**
```javascript
const hiddenGemsResults = $json.hiddenGemsSearch?.results || [];
const overratedResults = $json.overratedSearch?.results || [];

// Combine and score by upvotes/engagement signals in content
const insights = {
  hiddenGems: hiddenGemsResults
    .slice(0, 3)
    .map(r => ({
      title: r.title,
      snippet: r.content?.slice(0, 200),
      url: r.url,
      source: 'Reddit'
    })),
  overrated: overratedResults
    .slice(0, 3)
    .map(r => ({
      title: r.title,
      snippet: r.content?.slice(0, 200),
      url: r.url,
      source: 'Reddit'
    })),
  insiderTip: null
};

// Pass to Gemini node for natural language extraction
return {
  redditInsightsRaw: insights,
  extractionPrompt: `
    From these Reddit posts about ${$json.destination}, extract:
    1. Top 3 genuine hidden gems NOT in typical tourist guides
    2. Top 3 places locals consider overrated or touristy
    3. One practical insider tip (timing, food, transport)
    
    Posts: ${JSON.stringify(insights)}
    
    Respond as JSON:
    {
      "hiddenGems": [{ "place": "", "reason": "", "tip": "" }],
      "overrated": [{ "place": "", "reason": "" }],
      "insiderTip": ""
    }
  `
};
```

---

### 5.2 F27 — Wikipedia Cultural Guide Tool

```
Type: toolHttpRequest
Name: Wikipedia Cultural Guide
Description: "Fetch brief history and cultural etiquette tips for any 
  landmark, attraction, or neighborhood. ALWAYS call this for each major 
  attraction in the itinerary. Returns: 300-char summary, thumbnail, 
  cultural tip (e.g. remove shoes, dress code, photography rules)."

URL: https://en.wikipedia.org/api/rest_v1/page/summary/{location_name}
Method: GET
URL path parameter: location_name → {{ $fromAI('locationName', 'Landmark name') }}
Headers:
  User-Agent: AiTravelPlanner/1.0 (contact@aitravel.app)
  Accept: application/json
  
Note: No API key required. Free forever.
```

---

### 5.3 F28 — ExchangeRate-API Tool

```
Type: toolHttpRequest
Name: Currency Exchange Rate
Description: "Fetch the latest exchange rate between two currencies.
  Use this ALWAYS at the start of trip planning to calculate:
  1. The daily survival cost basket in local currency
  2. Per-person budget in local currency  
  FREE tier: 1,500 requests/month — sufficient for this project."

URL: https://v6.exchangerate-api.com/v6/{API_KEY}/pair/{baseCurrency}/{targetCurrency}
Method: GET
URL parameters dynamically set from entities.currency and destination currency
Returns: { conversion_rate, base_code, target_code, time_last_update_utc }
```

---

## 6. APIs and Integrations (v2.0 Complete List)

### 6.1 Google Maps Platform

| API | Endpoint | Use Case | Feature |
|---|---|---|---|
| **Directions API** | `maps.googleapis.com/maps/api/directions/json` | Route between locations | F6 |
| **Directions API (Transit)** | Same + `mode=transit&transit_mode=bus\|subway` | Last-mile airport → hotel | **F29** |
| **Places API** | `.../place/nearbysearch/json` | Hotels, restaurants, ATMs | F12, F13 |
| **Place Details** | `.../place/details/json` | Hours, ratings, photos | F12 |
| **Distance Matrix** | `.../distancematrix/json` + `departure_time` | Rush-hour travel time | **F25** |
| **Geocoding** | `.../geocode/json` | Address → coordinates | F6 |
| **Static Maps** | `.../staticmap` | Map images in email | F7 |

### 6.2 New v2.0 APIs

| API | Auth | Free Tier | Feature | Registration |
|---|---|---|---|---|
| **OpenWeatherMap** | API Key | 60 calls/min | F20 (Cron replanning) | openweathermap.org |
| **SerpApi** | API Key | 100 searches/month | F23 (Price Watch) | serpapi.com |
| **Tavily Search API** | API Key | 1,000 searches/month | F24 (Reddit Sentiment) | tavily.com |
| **Wikipedia REST API** | None | Unlimited | F27 (Cultural Guide) | No registration |
| **ExchangeRate-API** | API Key | 1,500 req/month | F28 (Purchasing Power) | exchangerate-api.com |
| **Api2Pdf** | API Key | 100 PDFs/month | F26 (PDF Export) | api2pdf.com |
| **Google Cloud TTS** | Service Account | 4M chars/month | F30 (Audio Briefing) | console.cloud.google.com |

---

## 7. Data Structures (v2.0 Extended)

### 7.1 Core Itinerary Schema (v2.0)

```json
{
  "tripId": "uuid",
  "userId": "uuid",
  "destination": ["Bali"],
  "startDate": "2026-04-01",
  "endDate": "2026-04-05",
  "timezone": "Asia/Makassar",
  "groupSize": 3,
  "travelStyle": "adventure",
  "totalBudget": 100000,
  "currency": "INR",
  
  "days": [
    {
      "dayNumber": 1,
      "date": "2026-04-01",
      "theme": "Arrival & Cultural Exploration",
      "weather": { "condition": "Partly Cloudy", "tempC": 29, "rain": false },
      "hotel": { "name": "Ubud Jungle Resort", "address": "...", "pricePerNight": 4500 },
      "lastMileTransit": {
        "mode": "public_transit",
        "displayText": "Metro Line 2: Terminal 1 → Central Stn (8 stops, 22 min)\nBus #45: Central Stn → Hotel (3 stops, 8 min)",
        "totalDuration": "35 mins",
        "departureTime": "2026-04-01T14:00:00",
        "arrivalTime": "2026-04-01T14:35:00"
      },
      "activities": [
        {
          "name": "Tegallalang Rice Terraces",
          "type": "nature",
          "startTime": "2026-04-01T09:00:00",
          "endTime": "2026-04-01T11:30:00",
          "cost": 500,
          "address": "Tegallalang, Gianyar, Bali",
          "googleMapsLink": "https://...",
          "crowdLevel": "moderate",
          "confidenceScore": 0.92,
          "localGuide": {
            "summary": "Tegallalang Rice Terraces is a famous rice paddy field in Bali...",
            "culturalTip": "🙏 This is a sacred area — be respectful and avoid loud noise.",
            "thumbnail": "https://upload.wikimedia.org/...",
            "wikiUrl": "https://en.wikipedia.org/wiki/Tegallalang_Rice_Terraces"
          },
          "transitToNext": {
            "travelMinutes": 25,
            "needsBuffer": false,
            "mode": "driving"
          }
        }
      ],
      "meals": [
        {
          "type": "lunch",
          "restaurant": "Sari Organik",
          "estimatedCost": 350,
          "dietaryMatch": ["vegetarian"]
        }
      ]
    }
  ],
  
  "budgetSummary": {
    "totalBudget": 100000,
    "breakdown": { "accommodation": { "allocated": 35000, "actual": 31500 } },
    "utilization": "93.4%"
  },
  
  "purchasingPower": {
    "basket": {
      "coffee": { "usd": 2.50, "local": 206.25, "currency": "IDR" },
      "mealMidRange": { "usd": 15.00, "local": 1237.50, "currency": "IDR" },
      "busTicket": { "usd": 1.50, "local": 123.75, "currency": "IDR" }
    },
    "dailySurvivalCost": { "budget": 1567.50, "currency": "IDR" },
    "exchangeRate": 82.5,
    "note": "1 USD = 82.5 IDR"
  },
  
  "splittingLogic": {
    "totalSharedCosts": 15000,
    "perPersonShare": 5000,
    "breakdown": [
      { "item": "Car Rental", "total": 8000, "perPerson": 2667 },
      { "item": "Villa", "total": 7000, "perPerson": 2333 }
    ],
    "settlementTable": [
      { "person": "Alice", "paid": 8000, "owes": 0, "isOwed": 3000 },
      { "person": "Bob", "paid": 4000, "owes": 1000, "isOwed": 0 },
      { "person": "Charlie", "paid": 3000, "owes": 2000, "isOwed": 0 }
    ]
  },
  
  "localInsights": {
    "hiddenGems": [
      { "place": "Ceking Rice Terrace Warung", "reason": "Redditors say better view, fewer crowds", "tip": "Visit at 7 AM" }
    ],
    "overrated": [
      { "place": "Kuta Beach", "reason": "Overcrowded, very touristy per r/travel" }
    ],
    "insiderTip": "Buy a 10-ride Kura-Kura Bus pass at the airport for ₹200 — unlimited tourist areas"
  },
  
  "safetyInfo": { "score": 8, "advisories": ["Check visa on arrival", "Dengue precautions"] },
  "confidenceScore": 88,
  "generatedAt": "2026-04-01T10:00:00Z",
  "pdfUrl": "https://files.api2pdf.com/...",
  "audioSummaryBase64": "base64_mp3_data..."
}
```

---

## 8. Email Content Structure (v2.0)

```
Subject: Your Bali Trip Itinerary — 5 Days 🌴 (PDF + Audio Attached)

BODY SECTIONS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. 🗺️ TRIP OVERVIEW
   Destination | Dates | Group Size | Travel Style

2. 💰 BUDGET SUMMARY TABLE
   Category | Allocated | Actual | Status

3. 💱 PURCHASING POWER INDEX [NEW F28]
   Local Daily Survival Cost: IDR 1,567 (~$19 USD)
   Coffee: IDR 206 | Mid-Range Meal: IDR 1,237 | Bus: IDR 123

4. 🗓️ DAY-BY-DAY ITINERARY
   Day 1 — Arrival & Culture:
   ├── 🚇 Airport Transfer: Metro Line 2 + Bus (35 min) [NEW F29]
   ├── 09:00 Tegallalang Rice Terraces (2.5h | ₹500)
   │     📖 History: UNESCO-listed rice paddy with traditional Subak system
   │     ⚠️ Cultural Tip: Respect the irrigation system — don't wade in fields [NEW F27]
   │     🚗 Transit to next: 25 min via driving (no rush-hour buffer needed) [NEW F25]
   ├── 12:00 Lunch: Sari Organik (₹350 | vegetarian)
   ├── 14:00 Seminyak Beach
   │     📖 Wikipedia summary + any cultural tip...
   └── 🏨 Hotel Check-in: Ubud Jungle Resort (3PM | ₹4,500/night)

5. 🔍 LOCAL INSIGHTS FROM REDDIT [NEW F24]
   Hidden Gems: Ceking Rice Terrace Warung (fewer crowds, locals' choice)
   Skip If Crowded: Kuta Beach (per r/travel regulars)
   Insider Tip: Buy 10-ride bus pass at airport for ₹200

6. 📍 FULL ROUTE MAP (Google Maps link)

7. ⚠️ SAFETY TIPS
   Score: 8/10 | Visa on Arrival | Dengue Precautions

8. 🚨 EMERGENCY CONTACTS
   Police: 110 | Ambulance: 118 | Embassy: ...

9. 💰 GROUP EXPENSE SPLIT [NEW F21 — only if group > 1]
   ┌────────────┬──────────┬──────────┬──────────┐
   │ Person     │ Paid     │ Owes     │ Is Owed  │
   ├────────────┼──────────┼──────────┼──────────┤
   │ Alice      │ ₹8,000   │ —        │ ₹3,000   │
   │ Bob        │ ₹4,000   │ ₹1,000   │ —        │
   │ Charlie    │ ₹3,000   │ ₹2,000   │ —        │
   └────────────┴──────────┴──────────┴──────────┘

10. 📄 ATTACHMENTS
    - Bali_Itinerary.pdf (⬇️ Download for Offline Use) [NEW F26]
    - Day1_Audio_Briefing.mp3 (🎙️ 45-second voice summary) [NEW F30]

11. 📅 CALENDAR SYNC
    [Button: "✅ Sync to Google Calendar"] → POST /calendar-sync [NEW F22]

FOOTER: Generated by AI Travel Assistant | Confidence: 88% | v2.0
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

---

## 9. Error Handling Strategy (v2.0)

### 9.1 Graceful Degradation Matrix (v2.0 Extended)

| Component Failure | Degradation Strategy |
|---|---|
| GPT-4 unavailable | Failover to Claude → GPT-3.5 |
| Google Cloud TTS fails | Fallback to ElevenLabs → OpenAI TTS (F30) |
| Api2Pdf fails | Skip PDF; send email without attachment; log to error_logs (F26) |
| Tavily Search fails | Skip Reddit section; include note "Local insights unavailable" (F24) |
| Wikipedia API fails | Skip cultural tip; use "No cultural data available" placeholder (F27) |
| ExchangeRate-API fails | Skip Purchasing Power section; display "Exchange rates unavailable" (F28) |
| Google Maps Transit fails | Fall back to driving directions; note "Public transit unavailable" (F29) |
| Google Calendar fails | Provide .ics file download link (F22) |
| SerpApi Price Watch fails | Retry after 1h; log error; notify user after 3 consecutive failures (F23) |
| Weather API (Cron) fails | Skip replanning check; log; retry next 6h cycle (F20) |

### 9.2 Node-Level Error Config for New Nodes

All new HTTP Request nodes (F20–F30) must have:
- `continueOnFail: true`
- Retry attempts: 3
- Retry wait: exponential backoff (1s, 2s, 4s)
- Error output connected to: `Set Node → { error: true, source: "node_name" }` → PostgreSQL error log

---

## 10. Feature-to-Phase Mapping (v2.0 Phased Rollout)

| Phase | Duration | Features |
|---|---|---|
| **Phase 1: Core** | Weeks 1–3 | F1, F3, F4, F9, F19 |
| **Phase 2: Integrations** | Weeks 4–5 | F6, F12, F11, F28 (ExchangeRate) |
| **Phase 3: Intelligence** | Weeks 6–7 | F5 (RAG), F14 (Safety), F15, F13, F27 (Wikipedia) |
| **Phase 4: Delivery** | Week 8 | F7 (Email), F8, F2 (Voice), F26 (PDF), F30 (TTS Audio) |
| **Phase 5: Advanced** | Weeks 9–10 | F10, F17, F20 (Cron), F21 (Split), F22 (Cal. Sync), F23 (Price Watch), F24 (Reddit), F25 (Rush-Hour), F29 (Transit) |
| **Phase 6: Production** | Weeks 11–12 | F18 (Scaling), monitoring, A/B testing |

---

## 11. Complete Feature-to-Node Mapping Matrix (v2.0)

| Feature | Primary Nodes | Tools/APIs | Status |
|---|---|---|---|
| **F1** Multi-Agent | Supervisor Agent, Gemini LLM | All 9 tools | v1.0 |
| **F2** Voice | STT, Sentiment, TTS nodes | Whisper, ElevenLabs | v1.0 |
| **F3** Budget | Entity Extract, Budget IF, Budget Tool | ExchangeRate | v1.0 |
| **F4** Activity | Supervisor, RAG Tool, Weather Tool | Google Places, WeatherAPI | v1.0 |
| **F5** RAG | RAG Tool, PGVector, Embeddings | Gemini Embeddings, PGVector | v1.0 |
| **F6** Maps | Maps Tool, Maps Links Code | Google Maps APIs | v1.0 |
| **F7** Email | Gmail Node, Maps Links | Gmail API | v1.0 |
| **F8** Calendar | Calendar Events Code, Google Cal Node | Google Calendar API | v1.0 |
| **F9** Orchestration | All main pipeline nodes | All tools, Memory | v1.0 |
| **F10** Replanning | Quality IF, Replan Set, Supervisor | All tools (re-invoked) | v1.0 |
| **F11** Multi-City | Entity Extract, Supervisor, Maps Tool | Google Maps Directions | v1.0 |
| **F12** Hotels | Hotel Search Tool, Maps Tool | Google Places, Directions | v1.0 |
| **F13** Local | Hotel Search Tool (extended) | Google Places Nearby | v1.0 |
| **F14** Safety | Safety Tool, RAG Tool | Safety data embeddings | v1.0 |
| **F15** Group | Entity Extract, Budget Tool | — | v1.0 |
| **F16** Export | Gmail Node, Format Response | Gmail | v1.0 |
| **F17** Reminders | Calendar Events Code | Google Calendar | v1.0 |
| **F18** Scalable | Error Trigger, Error Logger | Redis, PostgreSQL | v1.0 |
| **F19** Quick Trip | Entity Extract, Supervisor | Reduced tool set | v1.0 |
| **F20** Auto Replan | Cron Trigger, Disruption Detector | OpenWeatherMap, SerpApi | **v2.0** |
| **F21** Expense Split | Budget Calculator Tool (extended) | Code Node | **v2.0** |
| **F22** Cal Sync | Approval Webhook, Split Out, Calendar Node | Google Calendar API | **v2.0** |
| **F23** Price Watch | Wait Node, SerpApi, Gmail | SerpApi Price Watch | **v2.0** |
| **F24** Reddit | Tavily Tool, Sentiment Code, Gemini | Tavily Search API | **v2.0** |
| **F25** Rush-Hour | Distance Matrix (with departure_time) | Google Maps Distance Matrix | **v2.0** |
| **F26** PDF | Api2Pdf HTTP Request, Gmail attachment | Api2Pdf | **v2.0** |
| **F27** Wikipedia | Wikipedia HTTP Tool, Cultural Formatter | Wikipedia REST API | **v2.0** |
| **F28** Purchasing Power | ExchangeRate Tool, Budget Calculator | ExchangeRate-API | **v2.0** |
| **F29** Last-Mile | Directions API (transit mode), Code | Google Maps Transit | **v2.0** |
| **F30** Audio Briefing | Google Cloud TTS, Briefing Script Code | Google Cloud TTS Neural2 | **v2.0** |

---

## 12. API Keys & Credentials Checklist (v2.0)

Set up the following in n8n's **Credentials** section before running:

### Existing Credentials (v1.0)
- [ ] **OpenAI API Key** — GPT-4o, Whisper, moderation
- [ ] **Google Gemini API Key** — Supervisor LLM, embeddings
- [ ] **ElevenLabs API Key** — TTS voice output
- [ ] **Google Maps API Key** — Directions, Places, Distance Matrix, Static Maps
- [ ] **Gmail OAuth2** — Email sending
- [ ] **Google Calendar OAuth2** — Calendar event creation
- [ ] **OpenWeatherMap API Key** — Weather forecast
- [ ] **SerpApi Key** — Flight/hotel searches

### New Credentials (v2.0)
- [ ] **Tavily API Key** — Reddit/web sentiment search (F24) — tavily.com
- [ ] **ExchangeRate-API Key** — Currency rates (F28) — exchangerate-api.com
- [ ] **Api2Pdf API Key** — HTML→PDF conversion (F26) — api2pdf.com
- [ ] **Google Cloud Service Account** — Google Cloud TTS (F30) — console.cloud.google.com
- [ ] **Telegram Bot Token** — Voice note delivery (F30, optional) — @BotFather on Telegram

---

## 13. Security & Compliance (v2.0)

| Layer | Measure |
|---|---|
| **Transport** | TLS 1.3 for all API calls; HTTPS only |
| **New API Keys** | All stored in n8n credential store — never in workflow JSON |
| **Wikipedia** | No PII sent — only landmark/city names transmitted |
| **Tavily/Reddit** | Search queries only — no user PII sent to Tavily |
| **Google Cloud TTS** | Only anonymized briefing text sent — no personal details |
| **Api2Pdf** | PDF files are temporary (auto-deleted after 24h by Api2Pdf) |
| **Audio Files** | MP3 audio briefings not stored permanently on server |
| **Price Watch** | User email and flight query stored in n8n execution context only (not in external DB) |

---

## 14. Deployment Topology (v2.0)

```
┌────────────────────────────────────────────────────────────────────┐
│                    Docker Compose Stack (v2.0)                     │
│                                                                    │
│  ┌──────────────┐  ┌────────────┐  ┌────────────┐  ┌──────────┐  │
│  │ n8n Main     │  │ n8n        │  │ n8n        │  │ n8n      │  │
│  │ (webhook +   │  │ Worker 1   │  │ Worker 2   │  │ Worker 3 │  │
│  │  scheduled)  │  │            │  │            │  │ (v2.0)   │  │
│  └──────┬───────┘  └─────┬──────┘  └──────┬─────┘  └────┬─────┘  │
│         │                │                │              │        │
│         └────────────────┴────────────────┴──────────────┘        │
│                                   │                               │
│                    ┌──────────────▼──────────────┐               │
│                    │     Redis 7 (Bull MQ)        │               │
│                    │  - Job queue for workflows   │               │
│                    │  - Session memory (TTL 24h)  │               │
│                    │  - Price watch state cache   │               │
│                    └─────────────────────────────┘               │
│                                                                    │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐   │
│  │ PostgreSQL 16        │  │ External Services                │   │
│  │ + pgvector           │  │ - Pinecone / PGVector            │   │
│  │ - User profiles      │  │ - Google Cloud TTS               │   │
│  │ - Trip plans         │  │ - Tavily Search                  │   │
│  │ - Agent executions   │  │ - Wikipedia REST                 │   │
│  │ - Error logs         │  │ - ExchangeRate-API               │   │
│  │ - Conversation logs  │  │ - Api2Pdf                        │   │
│  └──────────────────────┘  └──────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────┘
```

---

*End of Technical Blueprint v2.0*
*Features F1–F19: Original Architecture | Features F20–F30: Advanced Extension*
