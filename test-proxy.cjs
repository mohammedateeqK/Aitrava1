const PROXY_URL = 'https://travelproxy-uojp5qxwyq-uc.a.run.app';

async function test() {
  try {
    console.log(`Testing POST to ${PROXY_URL}...`);
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ message: 'Hello from proxy test', sessionId: '123' }),
    });
    
    console.log(`Status: ${res.status} ${res.statusText}`);
    const text = await res.text();
    console.log('Response body:', text);
  } catch (err) {
    console.error('Fetch error:', err);
  }
}

test();
