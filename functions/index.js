const { onRequest } = require('firebase-functions/v2/https')

const N8N_URL = 'https://n8n-1092247721378.europe-west1.run.app/webhook/travel-assistant'

exports.travelProxy = onRequest(
  { cors: true, region: 'us-central1', timeoutSeconds: 300, memory: '256MiB' },
  async (req, res) => {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
      res.set('Access-Control-Allow-Origin', '*')
      res.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
      res.set('Access-Control-Allow-Headers', 'Content-Type, Accept')
      res.set('Access-Control-Max-Age', '3600')
      res.status(204).send('')
      return
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }

    try {
      const response = await fetch(N8N_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(req.body),
      })

      const contentType = response.headers.get('content-type') || ''
      let data

      if (contentType.includes('application/json')) {
        data = await response.json()
      } else {
        const text = await response.text()
        try { data = JSON.parse(text) }
        catch { data = { response: text, status: 'success' } }
      }

      res.set('Access-Control-Allow-Origin', '*')
      res.status(response.status).json(data)
    } catch (err) {
      console.error('Proxy error:', err)
      res.set('Access-Control-Allow-Origin', '*')
      res.status(500).json({ status: 'error', message: String(err) })
    }
  }
)
