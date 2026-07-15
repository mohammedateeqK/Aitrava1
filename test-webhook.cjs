const WEBHOOK_URL = 'https://12.aitravelagentn8n.me/webhook/travel-assistant';

async function test() {
  try {
    console.log(`Testing POST to ${WEBHOOK_URL}...`);
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ message: 'Hello from test', sessionId: '123' }),
    });
    
    console.log(`Status: ${res.status} ${res.statusText}`);
    const text = await res.text();
    console.log('Response body:', text);
  } catch (err) {
    console.error('Fetch error:', err);
  }
}

test();
