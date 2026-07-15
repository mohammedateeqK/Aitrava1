import json

def load(path):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)

v11 = load(r"e:\B.tech\8th Sem\Aitravelo\V11.json")
nodes = v11.get('nodes', [])
connections = v11.get('connections', {})

print(f"TOTAL NODES: {len(nodes)}")
print("=" * 60)
print("NODE LIST:")
for n in nodes:
    extra = ""
    if n.get('disabled'):
        extra = " [DISABLED]"
    print(f"  {n['name']} ({n['type']} v{n.get('typeVersion', 1)}){extra}")

print("\n" + "=" * 60)
print("CONNECTIONS:")
for source, outgoing in connections.items():
    for conn_type, targets_list in outgoing.items():
        for out_idx, targets in enumerate(targets_list):
            for t in targets:
                print(f"  [{source}] --({conn_type}[{out_idx}])--> [{t['node']}] (type={t['type']}, index={t['index']})")

# Check for nodes NOT in the documented architecture
documented_nodes = [
    "Chat Trigger", "Webhook", "Normalize Input", "Voice Detection IF",
    "Decode Audio Base64", "Gemini STT", "Sentiment Analysis", "Gemini Moderation",
    "Safe Moderation Parse", "Moderation IF", "Blocked Response", "Entity Extraction",
    "Budget Gate IF", "Ask Budget", "PG GET Memory", "Parse Memory",
    "Supervisor Agent", "Google Gemini LLM", "Window Buffer Memory",
    "Weather_Forecast_Tool", "Budget_Calculator_Tool", "Google_Maps_Routes_Tool",
    "Hotel_Search_Tool", "Safety_Check_Tool", "Reddit_Sentiment_Tool",
    "Wikipedia_Cultural_Tool", "Exchange_Rate_Tool", "Flight_Search_Tool",
    "Format Response", "Quality Judge", "Parse Quality Score", "Quality Gate IF",
    "Replan Set", "Day 1 Briefing Script", "Google Cloud TTS", "Decode MP3 Binary",
    "Google TTS Fallback", "Google TTS Fallback Decode", "Prepare HTML Binary",
    "Gotenberg Request", "Merge Binary Data", "Gmail Send",
    "Log Agent Execution", "Memory Update", "PG SET Memory", "PostgreSQL INSERT",
    "Source Switch", "Respond to Webhook", "Chat End",
    "Cron Trigger", "Fetch Active Trips", "Has Active Trips IF", "Split In Batches",
    "Weather Forecast", "Disruption Detector", "Needs Replan IF",
    "Update Weather Check", "Trigger Main Workflow Replan", "Send Replan Notification",
    "Calendar Sync Webhook", "Respond Immediately", "HMAC Verify",
    "Fetch Trip from DB", "Trip Found IF", "Parse Itinerary",
    "Calendar Event Formatter", "Split Out Events", "Rate Limit Delay",
    "Create Calendar Event", "Update Calendar Synced", "Trip Not Found Log",
    "Price Watch Webhook", "Respond Watching", "Max Checks IF", "Expired Email",
    "Wait 24 Hours", "Store Price Watch Context", "SerpApi Flight Search",
    "Price Check", "Price Hit IF", "Price Alert Email", "Self Webhook Loop",
    "Error Trigger", "Format Error", "Log Error to DB", "Alert Email",
    "Note: Triggers", "Note: Agent Tools"
]

v11_names = set(n['name'] for n in nodes)
doc_names = set(documented_nodes)

print("\n" + "=" * 60)
print("NODES IN V11 BUT NOT DOCUMENTED:")
for name in sorted(v11_names - doc_names):
    n = [x for x in nodes if x['name'] == name][0]
    print(f"  + {name} ({n['type']})")

print("\nNODES DOCUMENTED BUT NOT IN V11:")
for name in sorted(doc_names - v11_names):
    print(f"  - {name}")
