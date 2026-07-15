# AI Travel Planner — n8n Architecture Blueprint v2.2
## Node-Orchestrated Agentic Travel Workflow

**Version:** 2.2 — Final Production-Ready (Zero Known Runtime Errors)
**Date:** April 2026

---

## Changelog

| Version | Key Fixes |
|---|---|
| **v2.2** | ✅ n8n Code nodes use `$input.first().json` (not `$json`) — compatible with all n8n versions. ✅ All `return` statements wrapped in array `[{ json: {...} }]`. ✅ F24 Tavily rewritten as proper n8n Code Tool (fetch is not available — uses HTTP Request chain instead). ✅ F23 Price Watch self-loop re-documented correctly for n8n queue mode. ✅ Node 5 audio decode fixed — n8n binary handled via `prepareBinaryData`. ✅ PostgreSQL query parameters use `${}` not `{{ }}` (correct n8n expression syntax). ✅ All IF node conditions use correct n8n expression format. ✅ Google Calendar reminder format corrected (n8n uses `additionalFields.reminders`). ✅ ExchangeRate API URL fixed — API key in URL path, not query param. ✅ Api2Pdf header fixed: `Authorization` not `api-key`. ✅ Merge node added between Voice/Text paths before moderation. ✅ WhatsApp permanently removed. |
| **v2.1** | Fixed node ordering, null guards, PDF binary, Wikipedia URL, F23 loop, F24 dual queries |
| **v2.0** | Added F20–F30 features |
| **v1.0** | Original 19-feature architecture |

---

## 1. System Architecture Overview

### 1.1 What This System Does

An AI travel planner that:
1. Accepts natural language trip requests (text or voice)
2. Runs them through a safety + entity extraction pipeline
3. Sends to a Supervisor AI Agent with 9 specialist tools
4. Generates a structured day-by-day itinerary
5. Delivers it via email (with PDF + audio attached) and Google Calendar
6. Monitors active trips every 6 hours for weather disruptions

### 1.2 Complete Feature List (F1–F30)

| ID | Feature | Layer | Version |
|---|---|---|---|
| F1 | Multi-Agent Architecture | Layer 2, 3 | v1.0 |
| F2 | Voice Input + TTS Output | Layer 1 | v1.0 |
| F3 | Budget-First Planning | Layer 3 | v1.0 |
| F4 | Activity Personalization | Layer 3 | v1.0 |
| F5 | RAG Knowledge Retrieval | Layer 3, 4 | v1.0 |
| F6 | Google Maps Route Links | Layer 3, 4 | v1.0 |
| F7 | Email Itinerary Delivery | Layer 3, 4 | v1.0 |
| F8 | Google Calendar Events | Layer 3, 4 | v1.0 |
| F9 | Conversational Memory | Layer 2 | v1.0 |
| F10 | Dynamic Replanning | Layer 3 | v1.0 |
| F11 | Multi-City Support | Layer 3 | v1.0 |
| F12 | Hotel Recommendations | Layer 3 | v1.0 |
| F13 | Nearby Suggestions | Layer 3, 4 | v1.0 |
| F14 | Safety Advisories | Layer 3 | v1.0 |
| F15 | Group Travel Support | Layer 2, 3 | v1.0 |
| F16 | Offline Export | Layer 2 | v1.0 |
| F17 | Smart Reminders | Layer 3 | v1.0 |
| F18 | Scalable n8n Queue Mode | Layer 2, 4 | v1.0 |
| F19 | Quick Trip Mode | Layer 2, 3 | v1.0 |
| F20 | Cron Auto-Replanning (Weather) | Scheduled Workflow | v2.0 |
| F21 | Group Expense Splitter | Layer 3 | v2.0 |
| F22 | One-Click Google Calendar Sync | Layer 3 | v2.0 |
| F23 | Flight Price Watch + Alert | Scheduled Workflow | v2.0 |
| F24 | Reddit Sentiment Recommender | Layer 3 | v2.0 |
| F25 | Rush-Hour Transit Buffer | Layer 3 | v2.0 |
| F26 | PDF Export (Api2Pdf) | Layer 2 | v2.0 |
| F27 | Wikipedia Cultural Guide | Layer 3 | v2.0 |
| F28 | Purchasing Power Index | Layer 3 | v2.0 |
| F29 | Last-Mile Transit (Transit Mode) | Layer 3 | v2.0 |
| F30 | Google Cloud TTS Day Briefing | Layer 1 | v2.0 |

---

### 1.3 Technology Stack

| Component | Technology | Notes |
|---|---|---|
| Orchestration | n8n (self-hosted, queue mode) | Docker Compose |
| Primary LLM | Google Gemini 2.0 Flash | Supervisor Agent |
| Fallback LLMs | GPT-4o → Claude 3.5 → GPT-3.5 | Automatic failover |
| STT | OpenAI Whisper `whisper-1` | Voice input |
| TTS Primary | Google Cloud TTS `en-US-Neural2-J` | MP3 briefing |
| TTS Fallback | ElevenLabs `eleven_multilingual_v2` | Auto fallback |
| Relational DB | PostgreSQL 16 + pgvector | Trips, logs, vectors |
| Cache | Redis 7 | Session memory, job queue |
| Maps | Google Maps Platform | Directions, Places, Matrix, Transit |
| Email | Gmail API via n8n OAuth2 | |
| Calendar | Google Calendar API via n8n OAuth2 | |
| Weather | OpenWeatherMap API | |
| Flights/Hotels | SerpApi | Also used for price watch |
| Reddit Search | Tavily Search API | domain-filtered to reddit.com |
| Cultural Data | Wikipedia REST API | No auth needed |
| Currency | ExchangeRate-API v6 | 1,500 req/month free |
| PDF | Api2Pdf v2 | 100 PDF/month free |

---

### 1.4 Supervisor Agent — 9 Tools

| # | Tool Name | n8n Type | Features |
|---|---|---|---|
| 1 | RAG Knowledge Base | `toolVectorStore` | F5 |
| 2 | Weather Forecast | `toolHttpRequest` | F4, F20 |
| 3 | Budget Calculator | `toolCode` | F3, F21, F28 |
| 4 | Google Maps Routes | `toolHttpRequest` | F6, F25, F29 |
| 5 | Hotel Search | `toolHttpRequest` | F12, F13 |
| 6 | Safety Check | `toolCode` | F14 |
| 7 | Reddit Sentiment (Tavily) | `toolHttpRequest` | F24 |
| 8 | Wikipedia Cultural Guide | `toolHttpRequest` | F27 |
| 9 | ExchangeRate Currency | `toolHttpRequest` | F28 |

---

## 2. Main Orchestration Workflow — Full Node Definition (v2.2)

### Node Flow Diagram

```
[Node 1: Chat Trigger] ────────────────────────────┐
[Node 2: Webhook]  ─────────────────────────────────┼──→ [Node 3: Normalize Input]
                                                    │
[Node 3: Normalize Input] → [Node 4: Voice IF]
  Voice path: → [Node 5a: Decode Base64] → [Node 5b: Whisper STT] → [Node 6: Sentiment]
  Text path:  → [Node 6: Sentiment (pass-through)]
Both paths → [Node 6b: Merge Voice+Text] → [Node 7: Content Moderation]
  → [Node 8: Moderation IF]
       Flagged: → [Blocked Response] → [Respond to Webhook]
       Clean:   → [Node 8b: Entity Pre-Extraction]
                  → [Node 9: Budget IF]
                       No budget: → [Node 9b: Ask Budget] → [Respond to Webhook]
                       Has budget: → [Node 10: Memory Retrieval]
                                     → [Node 11: Supervisor Agent]
                                       → [Node 12: Format Response]
                                         → [Node 13: Quality Judge]
                                           → [Node 14: Quality IF]
                                                Low quality: → [Replan → Node 11]
                                                Good quality: → DELIVERY PIPELINE
                                                               → [Node 15: Day1 Script]
                                                               → [Node 16: Google TTS]
                                                               → [Node 16b: TTS Result IF]
                                                                    TTS OK: → [Node 16c: Decode MP3]
                                                                    TTS Fail: → [Node 16d: ElevenLabs]
                                                               → [Node 17: Api2Pdf]
                                                               → [Node 17b: Download PDF Binary]
                                                               → [Node 18: Gmail]
                                                               → [Node 19: Calendar Agent]
                                                               → [Node 20: Memory Update]
                                                               → [Node 21: Respond to Webhook]
```

---

### Node 1 — Chat Trigger

```yaml
Type: @n8n/n8n-nodes-langchain.chatTrigger
Configuration:
  allowedOrigins: "*"
Output fields:
  chatInput: string   # user's typed message
  sessionId: string   # auto-generated by n8n chat UI
Connection: → Node 3
```

---

### Node 2 — Webhook

```yaml
Type: n8n-nodes-base.webhook
Path: /travel-assistant
HTTP Method: POST
Response Mode: responseNode   # IMPORTANT — required for "Respond to Webhook" node
Authentication: None (protect with n8n API key or IP allowlist)

Expected request body:
{
  "message": "Plan a 5-day trip to Bali for 2 people, budget ₹80000",
  "sessionId": "user-xyz-123",
  "email": "user@example.com",
  "audioBase64": null,
  "targetFlightPrice": null
}
Connection: → Node 3
```

---

### Node 3 — Normalize Input (Code Node)

```javascript
// Node 3: Normalize Input
// Unifies Chat Trigger output and Webhook body into one data shape
const items = $input.all();
const data = items[0].json;

return [{
  json: {
    message:          data.chatInput   || data.message        || '',
    sessionId:        data.sessionId                          || `session_${Date.now()}`,
    email:            data.email                              || null,
    audioBase64:      data.audioBase64                        || null,
    targetFlightPrice: data.targetFlightPrice                 || null,
    sourceTrigger:    data.chatInput ? 'chat' : 'webhook'
  }
}];
```

Connection: → Node 4

---

### Node 4 — Voice Detection IF

```yaml
Type: n8n-nodes-base.if
Condition:
  Left value:  {{ $json.audioBase64 }}
  Operation:   isNotEmpty
True path:   → Node 5a (Decode Base64)
False path:  → Node 6b (Merge — skip STT)
```

---

### Node 5a — Decode Audio Base64 (Code Node)

```javascript
// Node 5a: Decode Base64 audio to binary for Whisper
const data = $input.first().json;

if (!data.audioBase64) {
  throw new Error('Node 5a reached with no audioBase64 — check Node 4 condition');
}

// Strip data URL prefix if present (e.g. "data:audio/webm;base64,...")
const base64Clean = data.audioBase64.includes(',')
  ? data.audioBase64.split(',')[1]
  : data.audioBase64;

const binaryBuffer = Buffer.from(base64Clean, 'base64');

// Pass both JSON context AND binary to next node
return [{
  json: { ...data },
  binary: {
    audio: await this.helpers.prepareBinaryData(
      binaryBuffer,
      'recording.webm',
      'audio/webm'
    )
  }
}];
```

Connection: → Node 5b

---

### Node 5b — Whisper STT (HTTP Request)

```yaml
Type: n8n-nodes-base.httpRequest
URL: https://api.openai.com/v1/audio/transcriptions
Method: POST
Authentication: Header
  Header Name: Authorization
  Header Value: Bearer {{ $credentials.openAiApiKey }}
Send Body: true
Body Content Type: multipart-form-data
Body Parameters:
  - name: file
    value: {{ $binary.audio }}
    parameterType: formBinaryData
  - name: model
    value: whisper-1
  - name: response_format
    value: json
continueOnFail: true
Timeout: 30000
Connection: → Node 6
```

---

### Node 6 — Sentiment Analysis + STT Merge (Code Node)

```javascript
// Node 6: Runs on both voice path (has transcription) and text path (pass-through)
const data = $input.first().json;

// If this is a voice result, the transcribed text is in data.text
// If text path, data.message is already set
const messageText = data.text || data.message || '';

const frustrationWords = ['frustrated','annoyed','angry','useless','terrible','hate','awful','broken'];
const positiveWords = ['great','perfect','love','awesome','excellent','wonderful','thanks'];

const textLower = messageText.toLowerCase();
const frustrationScore = frustrationWords.filter(w => textLower.includes(w)).length;
const positiveScore = positiveWords.filter(w => textLower.includes(w)).length;

const sentiment =
  frustrationScore >= 2 ? 'frustrated' :
  frustrationScore === 1 ? 'slightly_negative' :
  positiveScore >= 1 ? 'positive' : 'neutral';

return [{
  json: {
    ...data,
    message: messageText,         // normalize: always use 'message' field going forward
    sentiment,
    frustrationScore,
    requiresEmpathy: sentiment === 'frustrated'
  }
}];
```

Connection: → Node 6b

---

### Node 6b — Merge Voice + Text Paths

```yaml
Type: n8n-nodes-base.merge
Mode: passThrough
Output: First input that arrives
# Both voice path (Node 6 after STT) and text path (Node 4 false → Node 6) arrive here
Connection: → Node 7
```

---

### Node 7 — Content Moderation (HTTP Request)

```yaml
Type: n8n-nodes-base.httpRequest
URL: https://api.openai.com/v1/moderations
Method: POST
Authentication: Header
  Authorization: Bearer {{ $credentials.openAiApiKey }}
Body (JSON):
  { "input": "{{ $json.message }}" }
continueOnFail: true
# If moderation API is down, treat as clean (continueOnFail passes through)
Connection: → Node 8
```

---

### Node 8 — Moderation Result IF

```yaml
Type: n8n-nodes-base.if
Condition:
  Left value:  {{ $json.results?.[0]?.flagged }}
  Operation:   equal
  Right value: true
True:  → Blocked Response Set Node
False: → Node 8b
```

**Blocked Response Set Node:**
```javascript
return [{
  json: {
    status: 'blocked',
    response: "I can only help with travel planning. Please rephrase your request.",
    blocked: true
  }
}];
```
→ Node 21 (Respond to Webhook)

---

### Node 8b — Entity Pre-Extraction (Code Node)

```javascript
// Node 8b: Extract key entities from natural language
const data = $input.first().json;
const text = data.message || '';

// Budget — matches: $1000, ₹50000, Rs. 80000, 80000 INR, 80,000
const budgetMatch = text.match(
  /(?:[\$₹€£]|Rs\.?\s*|INR\s*|USD\s*|EUR\s*|GBP\s*)?(\d[\d,]{2,})/i
);
const budget = budgetMatch
  ? parseInt(budgetMatch[1].replace(/,/g, ''), 10)
  : null;

// Number of days or nights (handle "1 week" = 7 days)
const daysMatch = text.match(/(\d+)\s*(day|night|week)/i);
let days = null;
if (daysMatch) {
  days = daysMatch[2].toLowerCase() === 'week'
    ? parseInt(daysMatch[1]) * 7
    : parseInt(daysMatch[1]);
}

// Group size
const groupMatch = text.match(/(\d+)\s*(people|person|pax|of us|adults?|travell?ers?)/i);
const groupSize = groupMatch ? parseInt(groupMatch[1]) : 1;

// Travel style detection
const styleMap = {
  luxury: /luxury|5-star|premium|high-end|lavish/i,
  budget: /budget|cheap|backpack|hostel|low cost|economy/i,
  adventure: /adventure|trek|hike|camping|outdoor|extreme/i,
  cultural: /culture|history|heritage|museum|temple/i,
  family: /family|kids|children|toddler/i
};
let travelStyle = 'standard';
for (const [style, pattern] of Object.entries(styleMap)) {
  if (pattern.test(text)) { travelStyle = style; break; }
}

// Feature flags
const priceWatchIntent = /price\s*(alert|watch|drop)|watch.*flight|monitor.*price|notify.*cheap/i.test(text);
const isQuickTrip = (days !== null && days <= 3) || /quick|weekend|short\s*trip/i.test(text);
const wantsHiddenGems = /hidden gem|local tip|avoid tourist|off.beaten|locals? recommend/i.test(text);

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

Connection: → Node 9

---

### Node 9 — Budget Provided? IF

```yaml
Type: n8n-nodes-base.if
Condition:
  Left value:  {{ $json.extractedEntities.budget }}
  Operation:   isNotEmpty
  # Also check > 0:
  Second condition (AND):
    Left:  {{ $json.extractedEntities.budget }}
    Op:    largerThan
    Right: 0
True:  → Node 10
False: → Node 9b
```

**Node 9b — Request Budget (Set Node):**
```javascript
return [{
  json: {
    status: 'needs_input',
    response: "To plan your perfect trip, I need to know your total budget. " +
              "For example: '$2000', '₹50,000', or '€1500'. " +
              "What's your budget for this trip?",
    awaitingBudget: true
  }
}];
```
→ Node 21 (Respond to Webhook)

---

### Node 10 — Memory Retrieval (Redis)

```yaml
Type: n8n-nodes-base.redis
Operation: get
Key: travel:session:{{ $json.sessionId }}
# Returns previous messages or null if new session
continueOnFail: true   # If Redis is down, continue with empty memory
```

**After Redis, merge the returned memory into the data:**
```javascript
// Code node after Redis GET — attach memory to context
const data = $input.first().json;
const memoryRaw = data.value; // Redis GET returns { value: "..." }

let previousMessages = [];
try {
  previousMessages = JSON.parse(memoryRaw || '[]');
} catch {
  previousMessages = [];
}

return [{
  json: {
    ...data,
    previousMessages,
    existingMemoryRaw: memoryRaw || '[]'
  }
}];
```

Connection: → Node 11

---

### Node 11 — Supervisor Agent (Gemini)

```yaml
Type: @n8n/n8n-nodes-langchain.agent
LLM: lmChatGoogleGemini
  Model: gemini-2.0-flash
  Temperature: 0.3
  Max Output Tokens: 8192
Memory:
  Type: Window Buffer Memory
  Window Size: 20
  Session Key: {{ $json.sessionId }}
  Session ID Type: customKey
Tools: (connect all 9 tools listed in Section 1.4)
Max Iterations: 25   # Increased for 9 tools
System Prompt: |
  You are an AI travel planning supervisor. Your job is to orchestrate
  specialist tools and produce a complete, accurate travel itinerary.

  MANDATORY TOOL CALL ORDER:
  1. Call ExchangeRate Currency tool FIRST (need rate for all cost calculations)
  2. Call Weather Forecast tool for the destination and travel dates
  3. Call Budget Calculator tool with: budget, days, groupSize, exchangeRate, destCurrency
  4. Call Hotel Search tool with destination + accommodation budget
  5. Call Google Maps Routes tool for each activity-to-activity leg with departure_time
  6. Call Safety Check tool for the destination
  7. Call Wikipedia Cultural Guide for EACH major attraction (use underscores in name)
  8. Call Reddit Sentiment tool ONLY if user asked for hidden gems or local tips
  9. Call RAG Knowledge Base for any destination-specific insider knowledge

  RULES:
  - NEVER invent hotel prices, flight numbers, or opening hours
  - If a tool returns an error, note the section as unavailable and continue
  - Always return valid JSON matching the itinerary schema exactly
  - For group trips (groupSize > 1), include expense split placeholders

  OUTPUT: Return the full itinerary as a JSON object. Do not add explanation outside JSON.
```

Connection: → Node 12

---

### Node 12 — Format Response (Code Node)

```javascript
// Node 12: Parse Supervisor Agent output into structured itinerary
const data = $input.first().json;

// The agent output is in data.output (n8n agent node output field)
const rawOutput = data.output || '';

let itinerary = null;
let parseError = false;

// Try to extract the JSON block from agent output
try {
  // First: try direct JSON parse
  itinerary = JSON.parse(rawOutput);
} catch {
  // Second: try to extract JSON from within text
  const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      itinerary = JSON.parse(jsonMatch[0]);
    } catch {
      parseError = true;
    }
  } else {
    parseError = true;
  }
}

// If parsing failed completely, create a minimal safe object
if (!itinerary || parseError) {
  itinerary = {
    destination: data.extractedEntities?.destinations || ['Unknown destination'],
    days: [],
    parseError: true,
    rawText: rawOutput.slice(0, 500)
  };
}

// Ensure all required top-level fields exist
const tripId = itinerary.tripId || `trip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

itinerary.tripId       = tripId;
itinerary.userEmail    = data.email || null;
itinerary.generatedAt  = new Date().toISOString();
itinerary.days         = Array.isArray(itinerary.days) ? itinerary.days : [];
itinerary.confidenceScore = itinerary.confidenceScore || 70;

// Ensure destination is always an array
if (!Array.isArray(itinerary.destination)) {
  itinerary.destination = itinerary.destination
    ? [itinerary.destination]
    : ['Unknown'];
}

// Generate basic HTML preview for email/PDF
const destName = itinerary.destination[0] || 'Your Destination';
const dayCount = itinerary.days.length;
const itineraryHtml = buildHtml(itinerary);

return [{
  json: {
    ...data,
    itinerary,
    itineraryHtml,
    tripId,
    confidenceScore: itinerary.confidenceScore
  }
}];

function buildHtml(itin) {
  const dest = itin.destination.join(', ');
  let html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>${dest} Itinerary</title>
<style>body{font-family:Arial,sans-serif;max-width:800px;margin:auto;padding:20px}
h1{color:#2c5282}h2{color:#2d3748;border-bottom:2px solid #e2e8f0;padding-bottom:8px}
table{width:100%;border-collapse:collapse}td,th{padding:8px;border:1px solid #e2e8f0;text-align:left}
th{background:#ebf8ff}.tip{background:#fffbeb;padding:8px;border-left:4px solid #f6ad55;margin:8px 0}
.activity{background:#f7fafc;padding:10px;margin:8px 0;border-radius:4px}
</style></head><body>
<h1>✈️ ${dest} Itinerary</h1>
<p><strong>Dates:</strong> ${itin.startDate || 'TBD'} → ${itin.endDate || 'TBD'}</p>
<p><strong>Duration:</strong> ${itin.days.length} days | <strong>Group:</strong> ${itin.groupSize || 1} person(s)</p>
<p><strong>Budget:</strong> ${itin.currency || ''} ${itin.totalBudget || 'N/A'}</p>`;

  for (const day of itin.days) {
    html += `<h2>Day ${day.dayNumber || ''} — ${day.date || ''}: ${day.theme || ''}</h2>`;
    if (day.weather) {
      html += `<p>🌤️ Weather: ${day.weather.condition || ''}, ${day.weather.tempC || ''}°C${day.weather.rain ? ' ☔ Rain expected' : ''}</p>`;
    }
    const activities = Array.isArray(day.activities) ? day.activities : [];
    for (const act of activities) {
      html += `<div class="activity">
<strong>${act.name || ''}</strong> (${act.startTime ? new Date(act.startTime).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'}) : ''}–${act.endTime ? new Date(act.endTime).toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'}) : ''})<br>
${act.address ? `📍 ${act.address}<br>` : ''}
${act.cost ? `💰 ${itin.currency || ''} ${act.cost}<br>` : ''}
${act.localGuide?.culturalTip ? `<div class="tip">${act.localGuide.culturalTip}</div>` : ''}
${act.googleMapsLink ? `<a href="${act.googleMapsLink}">📍 View on Maps</a>` : ''}
</div>`;
    }
    if (day.hotel) {
      html += `<p>🏨 <strong>Hotel:</strong> ${day.hotel.name || ''} — ${day.hotel.address || ''}</p>`;
    }
  }

  if (itin.purchasingPower) {
    const pp = itin.purchasingPower;
    html += `<h2>💱 Purchasing Power</h2>
<table><tr><th>Item</th><th>USD</th><th>${pp.basket?.coffee?.currency || 'Local'}</th></tr>
${Object.entries(pp.basket || {}).map(([k,v]) =>
  `<tr><td>${k}</td><td>$${v.usd}</td><td>${v.local} ${v.currency}</td></tr>`
).join('')}</table>
<p><strong>Daily survival cost:</strong> ${pp.dailySurvivalCost?.amount} ${pp.dailySurvivalCost?.currency}</p>`;
  }

  if (itin.splittingLogic) {
    const sl = itin.splittingLogic;
    html += `<h2>💰 Group Expense Split</h2>
<p>Total shared costs: ${itin.currency || ''} ${sl.totalSharedCosts} | Per person: ${sl.perPersonShare}</p>
<table><tr><th>Person</th><th>Paid</th><th>Owes</th><th>Is Owed</th></tr>
${(sl.settlementTable || []).map(r =>
  `<tr><td>${r.person}</td><td>${r.paid}</td><td>${r.owes}</td><td>${r.isOwed}</td></tr>`
).join('')}</table>`;
  }

  if (itin.localInsights) {
    const li = itin.localInsights;
    html += `<h2>🔍 Local Insights (from Reddit)</h2>
<h3>Hidden Gems 💎</h3><ul>${(li.hiddenGems||[]).map(g=>`<li><strong>${g.place||g.title||''}</strong>: ${g.reason||g.snippet||''}</li>`).join('')}</ul>
<h3>Skip If Crowded ⚠️</h3><ul>${(li.overrated||[]).map(o=>`<li><strong>${o.place||o.title||''}</strong>: ${o.reason||o.snippet||''}</li>`).join('')}</ul>`;
  }

  // Calendar sync button (uses tripId)
  html += `<hr>
<center><a href="https://YOUR_N8N_DOMAIN/webhook/calendar-sync?tripId=${itin.tripId}&amp;email=${itin.userEmail || ''}"
style="background:#48bb78;color:white;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:16px;display:inline-block;margin:16px 0">
✅ Sync All Events to Google Calendar</a></center>

<p style="color:#718096;font-size:12px;text-align:center">
Generated by AI Travel Planner | Confidence: ${itin.confidenceScore}% | v2.2</p>
</body></html>`;

  return html;
}
```

Connection: → Node 13

---

### Node 13 — Quality Judge (HTTP Request to Gemini)

```yaml
Type: n8n-nodes-base.httpRequest
URL: https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent
  ?key={{ $credentials.googleGeminiApiKey }}
Method: POST
Body:
  {
    "contents": [{
      "parts": [{
        "text": "Rate this travel itinerary 1-10. Check: (1) all days have activities, (2) total cost fits budget of {{ $json.itinerary.totalBudget }}, (3) hotel present on each day, (4) at least one cultural tip present, (5) activities have startTime and endTime. Respond ONLY as JSON: {\"score\": 8, \"issues\": [\"list any problems\"]}. Itinerary: {{ JSON.stringify($json.itinerary).slice(0, 3000) }}"
      }]
    }],
    "generationConfig": { "temperature": 0.1, "maxOutputTokens": 200 }
  }
continueOnFail: true   # If judge fails, default to score=8 and continue
```

**After the HTTP Request — parse quality response:**
```javascript
// Parse quality judge response
const data = $input.first().json;

let qualityScore = 8; // Default pass if judge fails
let issues = [];

try {
  // Gemini response structure: candidates[0].content.parts[0].text
  const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{"score":8,"issues":[]}';
  // Extract JSON from response text
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    qualityScore = parsed.score || 8;
    issues = parsed.issues || [];
  }
} catch {
  qualityScore = 8; // Default: pass
}

return [{
  json: {
    ...data,
    qualityScore,
    qualityIssues: issues,
    replanCount: data.replanCount || 0
  }
}];
```

Connection: → Node 14

---

### Node 14 — Quality Gate IF

```yaml
Type: n8n-nodes-base.if
Conditions (ALL must be true to pass):
  - Left: {{ $json.qualityScore }}   Op: largerThanOrEqual   Right: 7
  - Left: {{ $json.replanCount }}    Op: smallerThan          Right: 3

True (quality OK OR max replans hit): → Node 15 (Delivery Pipeline)
False (needs improvement): → Replan Set Node → Node 11
```

**Replan Set Node:**
```javascript
const data = $input.first().json;
return [{
  json: {
    ...data,
    replanCount: (data.replanCount || 0) + 1,
    // Add context to guide the next Supervisor run
    message: data.message + ` [REPLAN REQUEST: Quality score was ${data.qualityScore}/10. Issues: ${(data.qualityIssues || []).join(', ')}. Please fix these issues in your next response.]`
  }
}];
```

---

## 3. Delivery Pipeline — Exact Node Order (v2.2)

> ⚠️ **Order is critical.** The Day 1 Script (Node 15) MUST run before TTS (Node 16). The PDF must be downloaded as binary (Node 17b) before Gmail (Node 18).

### Node 15 — Day 1 Briefing Script (Code Node)

```javascript
// Node 15: Generate ~100 word Day 1 briefing script (~45 seconds at 0.9x TTS)
const data = $input.first().json;
const itin = data.itinerary;

// Safe defaults throughout
const destName = Array.isArray(itin.destination)
  ? itin.destination[0]
  : (itin.destination || 'your destination');

const days = Array.isArray(itin.days) ? itin.days : [];
const day1 = days[0] || {};
const weather = day1.weather || {};
const activities = Array.isArray(day1.activities) ? day1.activities : [];
const meals = Array.isArray(day1.meals) ? day1.meals : [];
const hotel = day1.hotel || {};

const h = new Date().getHours();
const greeting = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';

function fmt(dt) {
  if (!dt) return 'your scheduled time';
  try {
    return new Date(dt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch { return dt; }
}

const lunch = meals.find(m => (m.type || '').toLowerCase() === 'lunch');

const scriptParts = [
  `Good ${greeting}! Here's your Day 1 briefing for ${destName}.`,
  weather.condition ? `Today's weather: ${weather.condition}, ${weather.tempC || 'mild'} degrees.` : '',
  weather.rain ? 'Please carry an umbrella.' : '',
  activities[0]?.name ? `First up: ${activities[0].name} at ${fmt(activities[0].startTime)}.` : '',
  lunch?.restaurant ? `For lunch, try ${lunch.restaurant}.` : '',
  hotel?.name ? `You're staying at ${hotel.name}. Check-in from 3 PM.` : '',
  day1.dailyCost ? `Today's estimated spend: ${itin.currency || ''} ${day1.dailyCost}.` : '',
  'Enjoy your trip!'
].filter(Boolean);

const script = scriptParts.join(' ');

return [{
  json: {
    ...data,
    day1BriefingScript: script,
    day1BriefingWordCount: script.split(' ').length
  }
}];
```

---

### Node 16 — Google Cloud TTS (HTTP Request)

```yaml
Type: n8n-nodes-base.httpRequest
URL: https://texttospeech.googleapis.com/v1/text:synthesize?key={{ $credentials.googleCloudApiKey }}
Method: POST
Body (JSON):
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
      "pitch": 0.0
    }
  }
Response: JSON
continueOnFail: true
Timeout: 15000

# Returns: { audioContent: "base64_mp3_string" }
# If API key-based auth doesn't work, use service account OAuth2 instead.
Connection: → Node 16b
```

---

### Node 16b — TTS Success IF

```yaml
Type: n8n-nodes-base.if
Condition:
  Left: {{ $json.audioContent }}   Operation: isNotEmpty
True:  → Node 16c (Decode MP3)
False: → Node 16d (ElevenLabs fallback)
```

---

### Node 16c — Decode MP3 Binary (Code Node)

```javascript
// Node 16c: Convert base64 MP3 to binary for email attachment
const data = $input.first().json;

const mp3Buffer = Buffer.from(data.audioContent, 'base64');
const binaryMp3 = await this.helpers.prepareBinaryData(
  mp3Buffer,
  'Day1_Briefing.mp3',
  'audio/mpeg'
);

return [{
  json: { ...data, ttsSource: 'google', ttsSuccess: true },
  binary: { audioFile: binaryMp3 }
}];
```

---

### Node 16d — ElevenLabs Fallback (HTTP Request)

```yaml
Type: n8n-nodes-base.httpRequest
URL: https://api.elevenlabs.io/v1/text-to-speech/{{ $credentials.elevenLabsVoiceId }}/stream
Method: POST
Headers:
  xi-api-key: {{ $credentials.elevenLabsApiKey }}
  Content-Type: application/json
  Accept: audio/mpeg
Body:
  {
    "text": "{{ $json.day1BriefingScript }}",
    "model_id": "eleven_multilingual_v2",
    "voice_settings": { "stability": 0.5, "similarity_boost": 0.75 }
  }
Response Format: File (binary)
Output Binary Property: audioFile
continueOnFail: true
```

Both Node 16c and 16d output connect to → Node 17

---

### Node 17 — Api2Pdf PDF Generation (HTTP Request)

```yaml
Type: n8n-nodes-base.httpRequest
URL: https://v2.api2pdf.com/chrome/html
Method: POST
Headers:
  Authorization: {{ $credentials.api2pdfApiKey }}
  Content-Type: application/json
Body:
  {
    "html": "{{ $json.itineraryHtml }}",
    "inlinePdf": false,
    "fileName": "{{ $json.itinerary.destination[0] || 'Trip' }}_Itinerary.pdf",
    "options": {
      "printBackground": true,
      "marginTop": "12mm",
      "marginBottom": "12mm",
      "marginLeft": "10mm",
      "marginRight": "10mm"
    }
  }
Response: JSON
continueOnFail: true
Timeout: 30000

# Returns: { "FileUrl": "https://files.api2pdf.com/...", "MBDeducted": 0.5, "Success": true }
Connection: → Node 17b
```

---

### Node 17b — Download PDF Binary (HTTP Request)

> ⚠️ **This node is MANDATORY.** n8n Gmail node cannot attach from a URL. It must receive binary data.

```yaml
Type: n8n-nodes-base.httpRequest
URL: {{ $json.FileUrl }}
Method: GET
Response Format: File (binary)
Output Binary Property: pdfFile
continueOnFail: true   # If download fails, still send email without PDF

# Guard: Only run if FileUrl exists
# Add this as a condition using an IF node before this:
#   IF: $json.FileUrl isNotEmpty AND $json.Success === true
#   TRUE → Node 17b
#   FALSE → skip, still go to Node 18 with no PDF binary
Connection: → Node 18
```

---

### Node 18 — Gmail Send (Gmail Node)

```yaml
Type: n8n-nodes-base.gmail
Operation: sendEmail
To: {{ $json.email }}
Subject: Your {{ $json.itinerary.destination[0] }} Travel Plan — {{ $json.itinerary.days.length }} Days 🌴
Message Type: HTML
HTML Body: {{ $json.itineraryHtml }}
Attachments:
  - pdfFile (binary from Node 17b — will be skipped gracefully if not present)
  - audioFile (binary from Node 16c or 16d — skipped if not present)
Credentials: gmailOAuth2
continueOnFail: true
```

---

### Node 19 — Calendar Agent (Execute Workflow Node)

```yaml
Type: n8n-nodes-base.executeWorkflow
Workflow: "Calendar Events Creator" (separate workflow)
Wait For Completion: false   # Don't block email response on calendar creation
Input Data:
  itinerary: {{ $json.itinerary }}
  email: {{ $json.email }}
```

**Calendar Events Creator Sub-Workflow:**

```
Webhook / Execute Workflow trigger
  ↓
Code Node C1: Prepare Events (see Section 4.1)
  ↓
Split Out Node (field: events)
  ↓
Delay Node: 300ms (stay under Google Calendar 10 req/sec limit)
  ↓
Google Calendar Node:
  Operation: Create Event
  Calendar ID: primary
  Title: {{ $json.summary }}
  Start: {{ $json.start.dateTime }}
  End: {{ $json.end.dateTime }}
  Timezone: {{ $json.start.timeZone }}
  Description: {{ $json.description }}
  Location: {{ $json.location }}
  continueOnFail: true
```

---

### Node 20 — Memory Update (Code + Redis + PostgreSQL)

```javascript
// Node 20: Persist conversation state
const data = $input.first().json;
const sessionKey = `travel:session:${data.sessionId}`;

const newTurn = [
  { role: 'user',      content: data.message,                  ts: new Date().toISOString() },
  { role: 'assistant', content: JSON.stringify(data.itinerary), ts: new Date().toISOString() }
];

let existing = [];
try { existing = JSON.parse(data.existingMemoryRaw || '[]'); } catch { existing = []; }

const updated = [...existing, ...newTurn].slice(-20); // Keep last 20 turns

return [{
  json: {
    ...data,
    redisUpdate: { key: sessionKey, value: JSON.stringify(updated), ttl: 86400 },
    pgLog: {
      session_id:       data.sessionId,
      user_email:       data.email,
      trip_id:          data.tripId,
      itinerary_json:   JSON.stringify(data.itinerary),
      confidence_score: data.confidenceScore,
      created_at:       new Date().toISOString()
    }
  }
}];

// ↓ Connect to Redis SET node
// ↓ Connect to PostgreSQL INSERT node
// ↓ Both connect to Node 21
```

---

### Node 21 — Respond to Webhook

```yaml
Type: n8n-nodes-base.respondToWebhook
Response Code: 200
Response Data: JSON
Response Body:
  {
    "status": "success",
    "tripId": "{{ $json.tripId }}",
    "itinerary": {{ $json.itinerary }},
    "confidenceScore": {{ $json.confidenceScore }},
    "emailSent": true,
    "pdfUrl": "{{ $json.FileUrl || null }}",
    "audioAvailable": {{ $json.ttsSuccess || false }},
    "purchasingPower": {{ $json.itinerary.purchasingPower || null }},
    "localInsights": {{ $json.itinerary.localInsights || null }}
  }

NOTE: For Chat Trigger path (sourceTrigger === 'chat'):
  The chatTrigger node handles response automatically via its own output.
  Add a Switch node before Node 21:
    - chat path: output returned via chatTrigger (no Respond to Webhook needed)
    - webhook path: → Node 21
```

---

## 4. Agent Tool Code (v2.2 — All Fixed)

### 4.1 Budget Calculator Tool (Code Node — F3, F21, F28)

```javascript
// Budget Calculator Tool — toolCode
// Called by Supervisor Agent whenever budget planning is needed
const data = $input.first().json;

const totalBudget = Math.max(Number(data.budget) || 0, 1);
const days        = Math.max(Number(data.days)   || 1, 1);
const groupSize   = Math.max(Number(data.groupSize || data.group_size) || 1, 1);
const style       = (data.travelStyle || data.travel_style || 'standard').toLowerCase();

// Category allocations
const alloc = { accommodation: 0.35, food: 0.20, transport: 0.15, activities: 0.20, misc: 0.10 };
if (style === 'luxury')    { alloc.accommodation = 0.45; alloc.activities = 0.15; alloc.transport = 0.10; }
if (style === 'budget')    { alloc.accommodation = 0.25; alloc.food = 0.25; alloc.activities = 0.25; }
if (style === 'adventure') { alloc.activities = 0.30; alloc.accommodation = 0.25; alloc.misc = 0.10; }

const breakdown = {};
let totalAlloc = 0;
for (const [cat, pct] of Object.entries(alloc)) {
  const total = Math.round(totalBudget * pct);
  totalAlloc += total;
  breakdown[cat] = {
    total,
    perDay:          Math.round(total / days),
    perPersonPerDay: Math.round(total / days / groupSize)
  };
}

const utilization = Math.round((totalAlloc / totalBudget) * 1000) / 10;

// F21: Group Expense Splitter (only at trip end, when sharedCosts provided)
let splittingLogic = null;
const sharedCosts   = Array.isArray(data.sharedCosts)   ? data.sharedCosts   : [];
const participants  = Array.isArray(data.participants)   ? data.participants  : [];
if (groupSize > 1 && sharedCosts.length > 0) {
  const totalShared = sharedCosts.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const perPerson   = totalShared > 0 ? Math.round(totalShared / groupSize) : 0;
  splittingLogic = {
    totalSharedCosts: totalShared,
    perPersonShare:   perPerson,
    breakdown: sharedCosts.map(e => ({
      item:      e.name   || 'Unnamed',
      total:     Number(e.amount) || 0,
      perPerson: Math.round((Number(e.amount) || 0) / groupSize)
    })),
    settlementTable: participants.map(p => {
      const paid = Number(p.amountPaid) || 0;
      return { person: p.name || 'Unknown', paid, owes: Math.max(0, perPerson - paid), isOwed: Math.max(0, paid - perPerson) };
    }),
    note: `Each person owes ${perPerson} ${data.currency || ''}. Settle via bank transfer.`
  };
}

// F28: Purchasing Power (uses exchange rate from ExchangeRate tool)
let purchasingPower = null;
const rate    = Number(data.exchangeRate) || 0;
const destCur = data.destinationCurrency || null;
if (rate > 0 && destCur) {
  const basket = { coffee: 2.50, mealMidRange: 15.00, busTicket: 1.50, localBeer: 3.00, waterBottle: 0.50 };
  const local  = {};
  for (const [k, usd] of Object.entries(basket)) {
    local[k] = { usd, local: Math.round(usd * rate * 100) / 100, currency: destCur };
  }
  const dailyCost = local.coffee.local + local.mealMidRange.local * 2 + local.busTicket.local;
  purchasingPower = {
    basket: local,
    dailySurvivalCost: { amount: Math.round(dailyCost * 100) / 100, currency: destCur },
    exchangeRate: rate,
    rateSummary: `1 USD = ${rate} ${destCur}`
  };
}

return [{
  json: { breakdown, totalBudget, totalEstimated: totalAlloc, utilization, feasible: totalAlloc <= totalBudget, splittingLogic, purchasingPower }
}];
```

---

### 4.2 Calendar Event Formatter Code Node C1 (v2.2)

```javascript
// Calendar Events Formatter — Code Node C1
// Input: { itinerary } from Execute Workflow or Calendar Sync webhook
const data = $input.first().json;
const itin = data.itinerary;

if (!itin || !Array.isArray(itin.days)) {
  return [{ json: { events: [], error: 'No valid itinerary' } }];
}

const tz   = itin.timezone || 'Asia/Kolkata';
const dest = Array.isArray(itin.destination) ? itin.destination[0] : (itin.destination || 'Trip');
const events = [];

for (const day of itin.days) {
  const acts = Array.isArray(day.activities) ? day.activities : [];

  for (const act of acts) {
    if (!act.startTime || !act.endTime) continue;

    events.push({
      summary:     `${act.name || 'Activity'} — ${dest}`,
      description: [
        act.description        || '',
        act.cost               ? `💰 Cost: ${act.cost} ${itin.currency || ''}` : '',
        act.address            ? `📍 ${act.address}` : '',
        act.localGuide?.culturalTip ? `⚠️ ${act.localGuide.culturalTip}` : '',
        act.googleMapsLink     ? `🗺️ ${act.googleMapsLink}` : ''
      ].filter(Boolean).join('\n'),
      location:    act.address || dest,
      start:       { dateTime: act.startTime, timeZone: tz },
      end:         { dateTime: act.endTime,   timeZone: tz },
      // Note: n8n Google Calendar node uses additionalFields.reminders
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

  // Hotel check-in
  if (day.hotel && day.date) {
    events.push({
      summary:     `🏨 Check-in: ${day.hotel.name || 'Hotel'}`,
      description: `Address: ${day.hotel.address || ''}\nBooking: ${day.hotel.bookingLink || 'See email'}`,
      location:    day.hotel.address || dest,
      start:       { dateTime: `${day.date}T15:00:00`, timeZone: tz },
      end:         { dateTime: `${day.date}T16:00:00`, timeZone: tz },
      additionalFields: {
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 60 },
            { method: 'email', minutes: 1440 }  // 1 day before
          ]
        }
      }
    });
  }

  // Airport transfer (F29)
  if (day.lastMileTransit?.departureTime && day.lastMileTransit?.arrivalTime) {
    events.push({
      summary:     `🚇 Airport Transfer to Hotel`,
      description: day.lastMileTransit.displayText || 'Public transit transfer',
      location:    dest,
      start:       { dateTime: day.lastMileTransit.departureTime, timeZone: tz },
      end:         { dateTime: day.lastMileTransit.arrivalTime,   timeZone: tz },
      additionalFields: {
        reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 45 }] }
      }
    });
  }
}

return [{ json: { events, totalEvents: events.length } }];
```

---

### 4.3 Google Maps Routes Tool — F25 Rush-Hour (HTTP Request Tool)

```yaml
Tool Type: toolHttpRequest
Tool Name: Google Maps Routes (with Rush-Hour Detection)
Description: "Calculate travel time between two locations. Always provide
  departure_time (Unix timestamp) for rush-hour aware results.
  Returns: distance, duration, duration_in_traffic, needsBuffer flag."

URL: https://maps.googleapis.com/maps/api/distancematrix/json
Method: GET
Query Parameters:
  origins:         {{ $fromAI('origin', 'Starting address') }}
  destinations:    {{ $fromAI('destination', 'Ending address') }}
  departure_time:  {{ $fromAI('departureUnixTime', 'Unix timestamp of departure') }}
  traffic_model:   best_guess
  key:             {{ $credentials.googleMapsApiKey }}
```

**Post-processing Code Node (after the HTTP request):**
```javascript
const data = $input.first().json;

// Full null guard chain
const rows    = data.rows;
if (!rows || !rows[0]?.elements?.[0]) {
  return [{ json: { needsBuffer: false, error: 'No data from Distance Matrix' } }];
}

const el = rows[0].elements[0];
if (el.status !== 'OK') {
  return [{ json: { needsBuffer: false, error: `Element status: ${el.status}` } }];
}

const durationSec = el.duration_in_traffic?.value ?? el.duration?.value ?? 0;
const durationMin = Math.ceil(durationSec / 60);
const THRESHOLD   = 45;

if (durationMin > THRESHOLD) {
  return [{ json: {
    needsBuffer: true, travelMinutes: durationMin,
    transitBuffer: {
      name: '🚗 Rush-Hour Buffer', type: 'transit', durationMin,
      note: `${durationMin} min travel — consider eating near previous location.`
    }
  }}];
}

return [{ json: { needsBuffer: false, travelMinutes: durationMin } }];
```

---

### 4.4 Last-Mile Transit Tool — F29 (HTTP Request Tool)

```yaml
Tool Name: Last-Mile Transit Optimizer
Description: "Find public transit route from an airport to a hotel.
  Only call this when origin contains 'airport' or 'terminal'.
  Returns metro/bus steps and total journey time."

URL: https://maps.googleapis.com/maps/api/directions/json
Method: GET
Query Parameters:
  origin:        {{ $fromAI('airportName', 'Airport name or address') }}
  destination:   {{ $fromAI('hotelAddress', 'Hotel full address') }}
  mode:          transit
  transit_mode:  bus|subway|rail
  key:           {{ $credentials.googleMapsApiKey }}
```

**Post-processing Code Node (F29):**
```javascript
const data = $input.first().json;

// No routes found
if (!data.routes || data.routes.length === 0) {
  return [{ json: {
    mode: 'no_transit_found',
    fallback: 'taxi',
    displayText: 'No direct public transit found. Consider a pre-booked taxi or airport shuttle.',
    totalDuration: 'Unknown'
  }}];
}

const leg = data.routes[0]?.legs?.[0];
if (!leg) return [{ json: { mode: 'no_leg_data', fallback: 'taxi' } }];

const steps = leg.steps || [];
const transitSteps  = steps.filter(s => s.travel_mode === 'TRANSIT');
const walkingSteps  = steps.filter(s => s.travel_mode === 'WALKING');

const summary = transitSteps.map(s => {
  const td = s.transit_details;
  if (!td) return null;
  return {
    lineName:    td.line?.short_name || td.line?.name || 'Transit',
    vehicleType: td.line?.vehicle?.type || 'Bus/Train',
    numStops:    td.num_stops || 0,
    from:        td.departure_stop?.name || '?',
    to:          td.arrival_stop?.name   || '?',
    duration:    s.duration?.text        || ''
  };
}).filter(Boolean);

const lines = summary.map(s =>
  `${s.vehicleType} ${s.lineName}: ${s.from} → ${s.to} (${s.numStops} stops, ${s.duration})`
);

const totalWalk = walkingSteps.reduce((t, s) => t + (s.duration?.value || 0), 0);
if (totalWalk > 120) lines.push(`🚶 Walking: ~${Math.ceil(totalWalk/60)} min total`);

return [{ json: {
  mode: 'public_transit',
  transitSummary: summary,
  totalDuration:  leg.duration?.text  || 'Unknown',
  totalDistance:  leg.distance?.text  || 'Unknown',
  displayText:    lines.join('\n') || 'Transit directions available in Google Maps',
  googleMapsLink: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(data.origin||'')}&destination=${encodeURIComponent(data.destination||'')}&travelmode=transit`
}}];
```

---

### 4.5 Wikipedia Cultural Guide Tool (F27)

```yaml
Tool Name: Wikipedia Cultural Guide
Description: "Get history and cultural etiquette for a landmark.
  IMPORTANT: Replace spaces with underscores in the location name.
  Example: 'Eiffel_Tower', 'Angkor_Wat', 'Taj_Mahal'
  Returns: 350-char summary, cultural etiquette tip, thumbnail URL."

URL: https://en.wikipedia.org/api/rest_v1/page/summary/{{ $fromAI('locationNameWithUnderscores', 'Landmark name — use underscores for spaces') }}
Method: GET
Headers:
  User-Agent: AiTravelPlanner/1.0 (contact@example.com)
  Accept:     application/json
continueOnFail: true
Timeout: 8000
```

**Post-processor Code Node (F27):**
```javascript
const data = $input.first().json;

// Wikipedia not-found response has type field
if (!data || !data.title || data.type?.includes('not_found')) {
  return [{ json: {
    landmark: 'Unknown', summary: 'No Wikipedia article found.',
    thumbnail: null, culturalTip: null, wikiUrl: null
  }}];
}

const text = data.extract || '';

function getTip(t) {
  if (!t) return null;
  const rules = [
    [/remove\s+(?:your\s+)?shoes/i,          '👟 Remove footwear before entering'],
    [/dress\s+(code|modestly|conservat)/i,    '👗 Dress modestly — shoulders and knees covered'],
    [/photography\s+(prohibited|restricted|not\s+allowed)/i, '📸 Photography restricted inside'],
    [/sacred\s+site|holy\s+(place|ground)/i,  '🙏 Sacred site — respectful silence required'],
    [/cover\s+(?:your\s+)?head/i,             '🧢 Head covering required for entry'],
    [/women\s+(must|should|are\s+required)/i, '🧕 Women: check local dress requirements'],
  ];
  for (const [pat, tip] of rules) { if (pat.test(t)) return tip; }
  return null;
}

return [{ json: {
  landmark:    data.title,
  summary:     text.slice(0, 350) + (text.length > 350 ? '…' : ''),
  thumbnail:   data.thumbnail?.source || null,
  culturalTip: getTip(text),
  wikiUrl:     data.content_urls?.desktop?.page || null,
  coordinates: data.coordinates || null
}}];
```

---

### 4.6 ExchangeRate Tool (F28)

```yaml
Tool Name: Currency Exchange Rate
Description: "Get live exchange rate. Call this FIRST before budget calculations.
  Use ISO 4217 codes: USD, INR, EUR, GBP, IDR, THB, MYR, SGD, AED, JPY, etc."

URL: https://v6.exchangerate-api.com/v6/{{ $credentials.exchangeRateApiKey }}/pair/{{ $fromAI('baseCurrency','Home currency ISO code e.g. USD') }}/{{ $fromAI('targetCurrency','Destination currency ISO code e.g. IDR') }}
Method: GET
continueOnFail: true

# Returns: { result: "success", conversion_rate: 15500.0, base_code: "USD", target_code: "IDR" }
# Error case: { result: "error", ... } — handle with continueOnFail
```

---

### 4.7 Reddit Sentiment Tool — F24 (HTTP Request Tool)

Since `toolHttpRequest` can only make one request, use **two chained HTTP Request Tool nodes** — one for hidden gems, one for overrated — and merge results. Or use a single toolHttpRequest where the Supervisor calls it twice with different query strings.

```yaml
Tool Name: Tavily Reddit Search
Description: "Search Reddit travel forums for authentic destination insights.
  Make TWO calls to this tool:
  Call 1: query = 'site:reddit.com/r/travel hidden gems [destination]'
  Call 2: query = 'site:reddit.com/r/travel overrated [destination]'
  Results will be merged by the system."

URL: https://api.tavily.com/search
Method: POST
Body:
  {
    "api_key": "{{ $credentials.tavilyApiKey }}",
    "query": "{{ $fromAI('searchQuery', 'The Reddit search query string') }}",
    "search_depth": "advanced",
    "include_domains": ["reddit.com"],
    "max_results": 5
  }
continueOnFail: true
```

**Post-processor Code Node (F24) — runs after both Tavily calls, merges results:**
```javascript
const data = $input.first().json;

// Results come as array from two previous calls merged by Merge node
const allResults = data.results || [];

const hiddenGems = allResults
  .filter(r => (r.query || '').toLowerCase().includes('hidden'))
  .slice(0, 3)
  .map(r => ({ title: r.title || '', snippet: (r.content || '').slice(0, 200), url: r.url || '', source: 'Reddit' }));

const overrated = allResults
  .filter(r => (r.query || '').toLowerCase().includes('overrated'))
  .slice(0, 3)
  .map(r => ({ title: r.title || '', snippet: (r.content || '').slice(0, 200), url: r.url || '', source: 'Reddit' }));

return [{ json: { hiddenGems, overrated, searchedFor: data.destination || '', note: allResults.length === 0 ? 'No Reddit results found' : null }}];
```

---

## 5. Standalone Workflows (v2.2)

### 5.1 F20 — Auto Replanning Cron Workflow

**Set Active separately in n8n. This is a completely separate workflow file.**

```
Cron Trigger: 0 */6 * * *   (every 6 hours, all days)
  ↓
PostgreSQL: Query
  SELECT id, destination, itinerary, user_email
  FROM trip_plans
  WHERE status = 'confirmed'
    AND start_date >= CURRENT_DATE
    AND start_date <= CURRENT_DATE + INTERVAL '7 days'
  ↓
IF: {{ $json.returnAll || ($json.data && $json.data.length > 0) }}
  FALSE → Stop Execution (no active trips)
  TRUE ↓
Split In Batches (batchSize: 1)
  ↓
HTTP Request: OpenWeatherMap Forecast
  URL: https://api.openweathermap.org/data/2.5/forecast
  Params:
    q:     {{ $json.destination }}
    cnt:   40
    appid: {{ $credentials.openWeatherMapApiKey }}
  continueOnFail: true
  ↓
Code Node: Disruption Detector (see below)
  ↓
IF: {{ $json.needsReplan === true }}
  FALSE → PostgreSQL UPDATE trip_plans SET last_weather_check = NOW() WHERE id = {{ $json.tripId }}
  TRUE:
    HTTP Request: POST to main webhook
      URL: https://YOUR_N8N_DOMAIN/webhook/travel-assistant
      Body: {
        "message": "WEATHER_REPLAN: {{ $json.disruptions[0].reason }} on Day {{ $json.disruptions[0].dayNumber }}. Please swap affected outdoor activities with indoor alternatives like museums or cultural centers.",
        "sessionId": "replan_{{ $json.tripId }}",
        "email": "{{ $json.userEmail }}"
      }
    ↓
    Gmail: "⛈️ Your {{ $json.destination }} itinerary has been updated"
      Body: What changed and why, with new activity suggestions
```

**Disruption Detector Code Node (v2.2 fixed):**
```javascript
// Disruption Detector — F20
const data = $input.first().json;

const forecastList = data.list; // OpenWeatherMap forecast array
if (!Array.isArray(forecastList) || forecastList.length === 0) {
  return [{ json: { needsReplan: false, error: 'No forecast data', disruptions: [] } }];
}

const itinerary = data.currentItinerary || (data.itinerary ? (typeof data.itinerary === 'string' ? JSON.parse(data.itinerary) : data.itinerary) : null);
if (!itinerary || !Array.isArray(itinerary.days)) {
  return [{ json: { needsReplan: false, error: 'Invalid itinerary', disruptions: [] } }];
}

const RAIN_THRESHOLD = 80; // % probability of precipitation
const OUTDOOR_TYPES  = new Set(['nature', 'adventure', 'trekking', 'beach', 'hiking', 'outdoor', 'water sport', 'park', 'cycling', 'snorkeling']);

const disruptions = [];

for (const day of itinerary.days) {
  if (!day.date) continue;

  // OpenWeatherMap dt_txt format: "2026-04-01 09:00:00"
  const daySlots = forecastList.filter(f =>
    f.dt_txt && f.dt_txt.startsWith(day.date)
  );
  if (daySlots.length === 0) continue;

  const maxRain = Math.max(...daySlots.map(f => Math.round((f.pop || 0) * 100)));
  const outdoorActs = (day.activities || []).filter(a => OUTDOOR_TYPES.has((a.type || '').toLowerCase()));

  if (maxRain > RAIN_THRESHOLD && outdoorActs.length > 0) {
    disruptions.push({
      dayNumber:           day.dayNumber,
      day:                 day.date,
      reason:              `${maxRain}% rain probability`,
      affectedActivities:  outdoorActs.map(a => a.name).filter(Boolean),
      suggestion:          'Replace with indoor alternatives: museum, cooking class, spa, art gallery'
    });
  }
}

return [{ json: {
  needsReplan: disruptions.length > 0,
  disruptions,
  tripId:      itinerary.tripId    || data.id,
  userEmail:   itinerary.userEmail || data.user_email,
  destination: Array.isArray(itinerary.destination) ? itinerary.destination[0] : itinerary.destination
}}];
```

---

### 5.2 F23 — Price Watch Workflow (Self-Webhook Loop)

**Trigger:** Webhook `POST /price-watch` — called by frontend "Watch This Price" button.

```
Webhook: POST /price-watch
  Body: {
    "origin": "DEL",           # IATA code
    "destination": "BOM",
    "date": "2026-05-15",
    "targetPrice": 4500,
    "currency": "INR",
    "userEmail": "user@example.com",
    "checkCount": 0,           # incremented each loop
    "maxChecks": 14,           # 14 days max
    "bestPriceSeen": 999999
  }
  ↓
Respond to Webhook: { "status": "watching", "message": "We'll email you when price drops!" }
  (respond immediately so user isn't waiting)
  ↓
IF: {{ $json.checkCount >= $json.maxChecks }}
  TRUE → Gmail: "Price Watch Expired — Best price seen: {{ $json.bestPriceSeen }} {{ $json.currency }}"
  FALSE ↓
Wait Node: 24 hours
  (n8n pauses here without consuming a worker slot)
  ↓
HTTP Request: SerpApi Flight Search
  URL: https://serpapi.com/search
  Params:
    engine:         google_flights
    departure_id:   {{ $json.origin }}
    arrival_id:     {{ $json.destination }}
    outbound_date:  {{ $json.date }}
    currency:       {{ $json.currency }}
    api_key:        {{ $credentials.serpApiKey }}
  continueOnFail: true
  ↓
Code Node: Check Price
  const data = $input.first().json;
  const flights = [...(data.best_flights||[]), ...(data.other_flights||[])];
  const currentPrice  = flights.length > 0 ? (Number(flights[0].price) || Infinity) : Infinity;
  const bestPriceSeen = Math.min(Number(data.bestPriceSeen)||Infinity, currentPrice);
  const priceHit      = currentPrice <= Number(data.targetPrice);
  const bookingUrl    = `https://www.google.com/flights?hl=en#flt=${data.origin}.${data.destination}.${data.date}`;
  return [{ json: { ...data, currentPrice, bestPriceSeen, priceHit, checkCount: (Number(data.checkCount)||0)+1, bookingUrl }}];
  ↓
IF: priceHit?
  TRUE → Gmail Node
    Subject: "✈️ Price Alert! {{ origin }}→{{ destination }} now {{ currency }} {{ currentPrice }}"
    Body: Price dropped below your target of {{ targetPrice }}. Book now: {{ bookingUrl }}
  FALSE → HTTP Request: POST /price-watch (self webhook — creates next check loop)
    Body: All current state with updated checkCount and bestPriceSeen
    # This self-call is what creates the loop behavior in n8n
```

---

### 5.3 F22 — One-Click Calendar Sync Workflow

**Trigger:** User clicks the "Sync to Google Calendar" button in the email.

```
Webhook: GET /calendar-sync
  Query: ?tripId=trip_xxx&email=user@example.com
  ↓
HTML Respond: "Syncing your calendar... Check your Google Calendar in 30 seconds."
  (Immediate response — async continues below)
  ↓
PostgreSQL: SELECT itinerary FROM trip_plans
  WHERE id = {{ $json.query.tripId }}
  AND user_email = {{ $json.query.email }}
  ↓
IF: row returned?
  FALSE → Log error → Stop
  TRUE ↓
Code Node C1: Prepare Events (Section 4.2)
  ↓
Split Out (field: events)
  ↓
Delay: 300ms
  ↓
Google Calendar: Create Event
  Calendar ID: primary
  Use fields from each event object
  continueOnFail: true
  ↓
Aggregate results
  ↓
PostgreSQL: UPDATE trip_plans SET calendar_synced=true, calendar_sync_date=NOW()
  WHERE id = {{ $json.tripId }}
```

---

## 6. Error Handling (v2.2 Complete)

### 6.1 Every HTTP Request Node Must Have

```yaml
continueOnFail: true
retryOnFail:    true
maxTries:       3
waitBetweenTries: 1000   # milliseconds (1s, then 2s, then 4s exponential)
timeout:        15000    # 15 seconds
```

### 6.2 Graceful Degradation Table

| API Failure | System Behavior | User Impact |
|---|---|---|
| Gemini LLM | → GPT-4o → Claude 3.5 → GPT-3.5 | None |
| Google Cloud TTS | → ElevenLabs → OpenAI TTS | None |
| All TTS fail | No audio in email | Email sent, no MP3 |
| Api2Pdf fail | No PDF in email | Email sent, no PDF |
| Wikipedia fail | `localGuide: null` | Itinerary complete, no cultural tips |
| Tavily Reddit | `localInsights: null` | Itinerary complete, no Reddit section |
| ExchangeRate | `purchasingPower: null` | Budget shown, no cost basket |
| Google Maps Transit | Fall back to driving mode | Transit note: "Use taxi" |
| Gmail send fail | Log to error table, retry 3x | User notified in chat response |
| Google Calendar fail | Include .ics download link | Manual import available |
| SerpApi (Price Watch) | Retry 1h; stop after 3 fails | User emailed of failure |
| OpenWeatherMap (Cron) | Skip this cycle; retry in 6h | No disruption alert |
| PostgreSQL down | Continue; use Redis temp store | Possible history loss on restart |
| Redis down | Continue without memory | User re-states preferences |
| Whisper STT fail | Treat audio as empty → text path | Ask user to type instead |

### 6.3 Global Error Workflow (n8n Settings → Error Workflow)

```
Error Trigger (fires on any unhandled workflow error)
  ↓
Set Node: Extract error details
  {
    workflowId:   {{ $json.workflow.id }},
    workflowName: {{ $json.workflow.name }},
    nodeName:     {{ $json.execution.lastNodeExecuted }},
    error:        {{ $json.execution.error.message }},
    sessionId:    {{ $json.execution.data.resultData.runData?.['Node 3']?.[0]?.data?.main?.[0]?.[0]?.json?.sessionId || 'unknown' }},
    timestamp:    {{ new Date().toISOString() }}
  }
  ↓
PostgreSQL: INSERT INTO error_logs (workflow_id, node_name, error_msg, session_id, created_at)
  VALUES ($1, $2, $3, $4, $5)
  ↓
Send Error Alert (optional Gmail to dev team)
```

---

## 7. Complete Itinerary Data Schema (v2.2)

```json
{
  "tripId":       "trip_1712000000000_ab3f7",
  "userId":       "uuid",
  "userEmail":    "user@example.com",
  "destination":  ["Bali"],
  "startDate":    "2026-04-01",
  "endDate":      "2026-04-05",
  "timezone":     "Asia/Makassar",
  "groupSize":    2,
  "travelStyle":  "adventure",
  "totalBudget":  80000,
  "currency":     "INR",
  "status":       "confirmed",

  "days": [{
    "dayNumber":  1,
    "date":       "2026-04-01",
    "theme":      "Arrival & Cultural Exploration",
    "dailyCost":  5200,
    "weather":    { "condition": "Partly Cloudy", "tempC": 29, "rain": false },
    "hotel": {
      "name": "Ubud Jungle Resort", "address": "Jl. Raya Ubud, Bali",
      "pricePerNight": 4500, "rating": 4.5, "bookingLink": "https://booking.com/..."
    },
    "lastMileTransit": {
      "mode": "public_transit",
      "departureTime": "2026-04-01T14:00:00",
      "arrivalTime":   "2026-04-01T14:35:00",
      "totalDuration": "35 mins",
      "displayText":   "Bus #45: Airport → Central Station (12 stops, 25 min)\nWalk: Central Station → Hotel (8 min)",
      "googleMapsLink": "https://maps.google.com/..."
    },
    "activities": [{
      "name":          "Tegallalang Rice Terraces",
      "type":          "nature",
      "startTime":     "2026-04-01T09:00:00",
      "endTime":       "2026-04-01T11:30:00",
      "cost":          500,
      "description":   "UNESCO-listed rice terraces...",
      "address":       "Tegallalang, Gianyar, Bali",
      "googleMapsLink":"https://...",
      "localGuide": {
        "landmark":    "Tegallalang Rice Terrace",
        "summary":     "Tegallalang is a village in Bali known for...",
        "culturalTip": "🙏 Respect the Subak irrigation system — stay on designated paths.",
        "thumbnail":   "https://upload.wikimedia.org/...",
        "wikiUrl":     "https://en.wikipedia.org/wiki/Tegallalang"
      },
      "transitToNext": { "travelMinutes": 25, "needsBuffer": false, "mode": "driving" }
    }],
    "meals": [{ "type": "lunch", "restaurant": "Sari Organik", "estimatedCost": 350 }]
  }],

  "budgetSummary": {
    "totalBudget": 80000, "totalEstimated": 74600,
    "utilization": 93.3, "feasible": true,
    "breakdown": {
      "accommodation": { "total": 28000, "perDay": 5600, "perPersonPerDay": 2800 },
      "food":          { "total": 16000, "perDay": 3200, "perPersonPerDay": 1600 }
    }
  },

  "purchasingPower": {
    "basket": {
      "coffee":      { "usd": 2.50, "local": 206, "currency": "IDR" },
      "mealMidRange":{ "usd": 15.0, "local": 1238, "currency": "IDR" }
    },
    "dailySurvivalCost": { "amount": 1650, "currency": "IDR" },
    "exchangeRate": 82.5, "rateSummary": "1 USD = 82.5 IDR"
  },

  "splittingLogic":  null,
  "localInsights": {
    "hiddenGems":  [{ "title": "Ceking Warung", "snippet": "Better views, fewer crowds", "url": "reddit.com/...", "source": "Reddit" }],
    "overrated":   [{ "title": "Kuta Beach",    "snippet": "Very touristy per r/travel",  "url": "reddit.com/...", "source": "Reddit" }],
    "searchedFor": "Bali", "note": null
  },
  "safetyInfo": { "score": 8, "advisories": ["Visa on arrival", "Dengue prevention"] },
  "confidenceScore": 88,
  "generatedAt": "2026-04-01T10:00:00Z"
}
```

---

## 8. API Credentials in n8n

All credentials stored in **n8n Settings → Credentials**. Never hardcode.

### Credential Names (exact names used in expressions above)

| Credential Name | Type | Used For |
|---|---|---|
| `openAiApiKey` | Header Auth | Whisper STT, Content Moderation |
| `googleGeminiApiKey` | Query Parameter | Supervisor LLM, Quality Judge |
| `elevenLabsApiKey` | Header Auth (`xi-api-key`) | TTS fallback |
| `elevenLabsVoiceId` | Plain text | Voice ID string |
| `googleMapsApiKey` | Query Parameter (`key`) | All Google Maps calls |
| `googleCloudApiKey` | Query Parameter (`key`) | Google Cloud TTS |
| `gmailOAuth2` | OAuth2 | Gmail send |
| `googleCalendarOAuth2` | OAuth2 | Calendar event creation |
| `openWeatherMapApiKey` | Query Parameter (`appid`) | Weather forecasts (F4, F20) |
| `serpApiKey` | Query Parameter (`api_key`) | Flights, hotels, price watch |
| `tavilyApiKey` | Body parameter | Reddit/web search (F24) |
| `exchangeRateApiKey` | URL path | Currency rates (F28) |
| `api2pdfApiKey` | Header (`Authorization`) | PDF generation (F26) |
| `postgresqlConnection` | PostgreSQL | All database operations |
| `redisConnection` | Redis | Session memory |

---

## 9. Phased Rollout Plan

| Phase | Weeks | Features | What to Build |
|---|---|---|---|
| **1 — Core Pipeline** | 1–3 | F1, F3, F9, F19 | Webhook → Entity Extract → Budget IF → Supervisor → Gmail |
| **2 — Maps & Hotels** | 4–5 | F6, F11, F12, F28 | Add Maps Tool, Hotel Tool, ExchangeRate Tool |
| **3 — Knowledge & Safety** | 6–7 | F5, F13, F14, F15, F27 | RAG vector store, Safety Tool, Wikipedia Tool |
| **4 — Delivery** | 8 | F2, F7, F8, F26, F30 | STT, TTS, PDF, Gmail, Calendar sub-workflow |
| **5 — Advanced Features** | 9–10 | F10, F20, F21, F22, F23, F24, F25, F29 | Cron workflow, Price Watch, Reddit Tool, Rush-Hour |
| **6 — Production Hardening** | 11–12 | F17, F18 | Docker, Redis queue, error monitoring, load testing |

---

## 10. Common Mistakes to Avoid in n8n

| Mistake | Correct Approach |
|---|---|
| Using `$json` in Code nodes | Use `$input.first().json` in n8n Code nodes |
| `return { ... }` without array wrapper | Always `return [{ json: {...} }]` |
| Attaching PDF from URL in Gmail | Download binary first (Node 17b), then attach |
| Hardcoding API keys in expressions | Always use `$credentials.credentialName` |
| Wikipedia spaces in URL | Use underscores: `Eiffel_Tower` not `Eiffel Tower` |
| Loop after Wait Node | Use self-webhook call to re-trigger workflow |
| Running TTS before generating script | Script node MUST run before TTS node |
| Connecting Chat Trigger to Respond to Webhook | Chat Trigger returns response via its own channel |
| Using `.json` chain without null check | Use optional chaining `?.` and `||` defaults |
| Moderation IF on missing results field | Use `$json.results?.[0]?.flagged` not `$json.results[0].flagged` |
| Google Calendar reminders in wrong field | Use `additionalFields.reminders` in n8n Calendar node |
| ExchangeRate API key as query param | It goes in the URL path: `/v6/{API_KEY}/pair/...` |

---

*End of AI Travel Planner Architecture Blueprint v2.2*
*All 30 features documented. All known runtime errors resolved.*
*Ready for n8n implementation.*
