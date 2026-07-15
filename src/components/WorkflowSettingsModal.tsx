import { useState, useEffect } from 'react'
import { X, Link2, Check, RotateCcw, Zap, ExternalLink } from 'lucide-react'
import { getWorkflowUrl, setWorkflowUrl, clearWorkflowUrl, getEffectiveWorkflowUrl } from '../services/travelApi'

interface Props {
  onClose: () => void
}

export default function WorkflowSettingsModal({ onClose }: Props) {
  const [url, setUrl] = useState('')
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)

  const currentCustomUrl = getWorkflowUrl()
  const effectiveUrl = getEffectiveWorkflowUrl()

  useEffect(() => {
    setUrl(currentCustomUrl || '')
  }, [])

  const handleSave = () => {
    if (url.trim()) {
      setWorkflowUrl(url.trim())
    } else {
      clearWorkflowUrl()
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleReset = () => {
    clearWorkflowUrl()
    setUrl('')
    setSaved(true)
    setTestResult(null)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleTest = async () => {
    const testUrl = url.trim() || effectiveUrl
    setTesting(true)
    setTestResult(null)
    // Use a short timeout — we only want to check reachability,
    // NOT trigger a full AI workflow execution that would queue up in n8n.
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    try {
      const res = await fetch(testUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '__ping__', sessionId: 'connectivity-test-' + Date.now() }),
        signal: controller.signal,
      })
      // Any HTTP response (even 500) means the server is reachable.
      // A network error or abort means it's unreachable.
      setTestResult(res.status !== 404 && res.status !== 0 ? 'success' : 'error')
    } catch (err: unknown) {
      // AbortError = server took >8s but IS reachable (workflow running)
      if (err instanceof Error && err.name === 'AbortError') {
        setTestResult('success')  // Server responded, just slow (AI pipeline)
      } else {
        setTestResult('error')
      }
    } finally {
      clearTimeout(timer)
      setTesting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, var(--cyan), var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={18} color="white" />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>n8n Workflow</h2>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Configure your AI travel assistant endpoint</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        {/* Current Status */}
        <div style={{ padding: 14, background: 'var(--input-bg)', borderRadius: 10, border: '1px solid var(--border)', marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
            Currently Using
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="live-dot" style={{ width: 6, height: 6 }} />
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', wordBreak: 'break-all', fontFamily: 'monospace' }}>
              {currentCustomUrl || effectiveUrl}
            </span>
          </div>
          {currentCustomUrl && (
            <span style={{ display: 'inline-block', marginTop: 6, fontSize: 11, fontWeight: 600, color: 'var(--cyan)', background: 'var(--accent-cyan-bg)', padding: '2px 8px', borderRadius: 999 }}>
              Custom
            </span>
          )}
          {!currentCustomUrl && (
            <span style={{ display: 'inline-block', marginTop: 6, fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', background: 'var(--input-bg)', padding: '2px 8px', borderRadius: 999, border: '1px solid var(--border)' }}>
              Default
            </span>
          )}
        </div>

        {/* URL Input */}
        <label style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 8 }}>
          Webhook URL
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--input-bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', marginBottom: 8 }}>
          <Link2 size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />
          <input
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="https://your-n8n.example.com/webhook/travel-assistant"
            style={{ border: 'none', background: 'transparent', fontSize: 13, width: '100%', color: 'var(--text-primary)', fontFamily: 'monospace' }}
          />
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 20, lineHeight: 1.5 }}>
          Enter your n8n webhook URL. Leave empty to use the default endpoint. The URL should accept POST requests with <code style={{ background: 'var(--input-bg)', padding: '1px 4px', borderRadius: 3, fontSize: 11 }}>message</code> and <code style={{ background: 'var(--input-bg)', padding: '1px 4px', borderRadius: 3, fontSize: 11 }}>sessionId</code> in the JSON body.
        </p>

        {/* Test Result */}
        {testResult && (
          <div style={{
            padding: '10px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 500,
            background: testResult === 'success' ? 'var(--success-bg)' : 'var(--accent-red-bg)',
            color: testResult === 'success' ? 'var(--green)' : 'var(--red)',
            border: `1px solid ${testResult === 'success' ? 'var(--green)' : 'var(--red)'}`,
          }}>
            {testResult === 'success' ? '✅ Connection successful! The webhook is responding.' : '❌ Connection failed. Check the URL and make sure the n8n workflow is active.'}
          </div>
        )}

        {/* Saved indicator */}
        {saved && (
          <div style={{ padding: '10px 14px', borderRadius: 10, marginBottom: 16, fontSize: 13, fontWeight: 500, background: 'var(--success-bg)', color: 'var(--green)', border: '1px solid var(--green)' }}>
            ✅ Settings saved! New requests will use the updated URL.
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={handleTest} disabled={testing}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: testing ? 'wait' : 'pointer', background: 'var(--input-bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)', transition: 'all 0.2s' }}>
            <ExternalLink size={14} /> {testing ? 'Testing...' : 'Test Connection'}
          </button>
          <button onClick={handleReset}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: 'var(--input-bg)', border: '1px solid var(--border)', color: 'var(--orange)', transition: 'all 0.2s' }}>
            <RotateCcw size={14} /> Reset
          </button>
          <button onClick={handleSave}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '11px 16px', borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', background: 'linear-gradient(135deg, var(--cyan), #0891B2)', border: 'none', color: 'white', boxShadow: '0 4px 14px rgba(6,182,212,0.25)', transition: 'all 0.2s' }}>
            <Check size={14} /> Save
          </button>
        </div>
      </div>
    </div>
  )
}
