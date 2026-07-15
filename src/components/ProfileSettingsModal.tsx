import { X, User, Mail, CheckCircle2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function ProfileSettingsModal({ 
  onClose, 
  onUpdate 
}: { 
  onClose: () => void,
  onUpdate: (newName: string) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setName(session.user.user_metadata?.full_name || '')
        setEmail(session.user.email || '')
      }
    })
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg('')
    setSuccessMsg('')
    
    // Update user metadata in Supabase
    const { error } = await supabase.auth.updateUser({
      data: { full_name: name }
    })
    
    setIsLoading(false)
    
    if (error) {
      setErrorMsg(error.message)
    } else {
      setSuccessMsg('Profile updated successfully!')
      onUpdate(name) // Update parent state without refreshing
      setTimeout(() => onClose(), 1500)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content fade-in" onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Account Profile</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>

        {errorMsg && (
          <div style={{ background: '#FEF2F2', color: '#DC2626', padding: '12px', borderRadius: '8px', fontSize: '14px', border: '1px solid #FCA5A5', marginBottom: 20 }}>
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#ECFDF5', color: '#059669', padding: '12px', borderRadius: '8px', fontSize: '14px', border: '1px solid #10B981', marginBottom: 20 }}>
            <CheckCircle2 size={18} /> {successMsg}
          </div>
        )}

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          
          {/* Email (Read Only) */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Email Address</label>
            <div style={{ 
              display: 'flex', alignItems: 'center', gap: 12, 
              background: 'var(--bg)', border: '1px solid var(--border)', 
              borderRadius: 12, padding: '12px 16px', opacity: 0.7
            }}>
              <Mail size={18} color="var(--text-muted)" />
              <input 
                type="text" value={email} disabled
                style={{ border: 'none', background: 'transparent', fontSize: 14, width: '100%', color: 'var(--text-primary)', outline: 'none' }}
              />
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>Email addresses cannot be changed currently.</p>
          </div>

          {/* Name Field */}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>Full Name</label>
            <div style={{ 
              display: 'flex', alignItems: 'center', gap: 12, 
              background: 'var(--bg-white)', border: '1px solid var(--border)', 
              borderRadius: 12, padding: '12px 16px',
              transition: 'all 0.2s'
            }}>
              <User size={18} color="var(--text-muted)" />
              <input 
                type="text" required
                placeholder="Jane Doe"
                value={name} onChange={e => setName(e.target.value)}
                style={{ border: 'none', background: 'transparent', fontSize: 14, width: '100%', color: 'var(--text-primary)', outline: 'none' }}
              />
            </div>
          </div>

          {/* User Plan */}
          <div style={{ padding: '16px', background: 'var(--bg)', borderRadius: 12, border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Current Plan</h3>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>Pro Plan</span>
              <span style={{ background: 'var(--cyan)', color: 'white', padding: '4px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>Active</span>
            </div>
          </div>

          <button 
            type="submit" disabled={isLoading}
            style={{
              marginTop: 12, background: 'var(--cyan)',
              color: 'white', border: 'none', borderRadius: 12,
              padding: '12px', fontSize: 15, fontWeight: 600,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.7 : 1, transition: 'all 0.2s'
            }}
          >
            {isLoading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}
