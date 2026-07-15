const HOSTING_URL = 'https://aitravel-b3ec7.web.app/api/travel';

async function test() {
  try {
    const prompt = '7 days in Bali for 2, budget ₹1,20,000\n\nContext: Budget: ₹60,000 | Dates: Oct 12 – Oct 24, 2026 | Style: Adventure, Beach';
    console.log(`Testing POST to ${HOSTING_URL} with complex prompt...`);
    const start = Date.now();
    const res = await fetch(HOSTING_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ message: prompt, sessionId: 'test-session-123' }),
    });
    
    const end = Date.now();
    console.log(`Time taken: ${(end - start)/1000}s`);
    console.log(`Status: ${res.status} ${res.statusText}`);
    const text = await res.text();
    console.log('Response body:', text);
  } catch (err) {
    console.error('Fetch error:', err);
  }
}

test();
