import { X, Moon, Sun, Monitor, Zap } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function ThemeSettingsModal({ onClose }: { onClose: () => void }) {
  const [theme, setTheme] = useState<string>('light')

  useEffect(() => {
    const stored = localStorage.getItem('theme_preference') || 'light'
    setTheme(stored)
  }, [])

  const applyTheme = (newTheme: string) => {
    setTheme(newTheme)
    localStorage.setItem('theme_preference', newTheme)
    
    if (newTheme === 'light') {
      document.documentElement.removeAttribute('data-theme')
    } else if (newTheme === 'system') {
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        document.documentElement.setAttribute('data-theme', 'dark')
      } else {
        document.documentElement.removeAttribute('data-theme')
      }
    } else {
      document.documentElement.setAttribute('data-theme', newTheme)
    }
  }

  const options = [
    { id: 'light', label: 'Classic Light', icon: Sun, colors: ['#FFFFFF', '#F8FAFC', '#06B6D4'] },
    { id: 'dark', label: 'Modern Dark', icon: Moon, colors: ['#020617', '#0F172A', '#06B6D4'] },
    { id: 'midnight', label: 'Midnight Nebula', icon: Moon, colors: ['#0B0E14', '#161B22', '#A78BFA'] },
    { id: 'ocean', label: 'Deep Ocean', icon: Zap, colors: ['#082F49', '#0C4A6E', '#22D3EE'] },
    { id: 'forest', label: 'Emerald Forest', icon: Zap, colors: ['#052E16', '#064E3B', '#10B981'] },
    { id: 'system', label: 'System Sync', icon: Monitor, colors: ['#F1F5F9', '#1E293B', '#94A3B8'] },
  ] as const

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content fade-in" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Theme Preferences</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>
          Choose how the dashboard looks to you. Select "System Default" to automatically switch based on your operating system settings.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {options.map(opt => (
            <button 
              key={opt.id}
              onClick={() => applyTheme(opt.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 16,
                padding: '12px 16px', borderRadius: 12,
                background: theme === opt.id ? 'var(--cyan)' : 'var(--bg)',
                color: theme === opt.id ? 'white' : 'var(--text-primary)',
                border: `1px solid ${theme === opt.id ? 'var(--cyan)' : 'var(--border)'}`,
                cursor: 'pointer', fontSize: 15, fontWeight: 600,
                transition: 'all 0.2s', textAlign: 'left',
                width: '100%'
              }}
            >
              <div style={{ display: 'flex', gap: 3, marginRight: 8 }}>
                {opt.colors.map((c, i) => (
                  <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c, border: '1px solid rgba(0,0,0,0.1)' }} />
                ))}
              </div>
              <opt.icon size={18} style={{ opacity: 0.8 }} />
              <span style={{ flex: 1 }}>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
