import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Zap, Mail, Lock, User, ArrowRight } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function SignupPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg('')
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } }
    })
    
    setIsLoading(false)
    
    if (error) {
      setErrorMsg(error.message)
    } else {
      window.location.href = '/dashboard'
    }
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-white)' }}>
      
      {/* ── Left Side (Form) ── */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        padding: '32px 40px',
        maxWidth: 560,
        margin: '0 auto',
        width: '100%',
        justifyContent: 'center'
      }}>
        
        {/* Header Elements */}
        <div style={{ width: '100%', marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 500, textDecoration: 'none', transition: 'color 0.2s' }}>
            <ArrowLeft size={16} /> Back to home
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#06B6D4,#8B5CF6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={14} color="white" />
            </div>
            <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.3px', color: 'var(--text-primary)' }}>OrchTravel<span style={{ color: 'var(--cyan)' }}>AI</span></span>
          </div>
        </div>

        {/* Form Container */}
        <div style={{ width: '100%', maxWidth: 380, margin: '0 auto' }} className="fade-in">
          <h1 style={{ fontSize: 32, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8, letterSpacing: '-1px' }}>Create an account</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 32, lineHeight: 1.5 }}>
            Join OrchTravelAI to orchestrate your perfect trip in seconds.
          </p>

          <form onSubmit={handleSignup} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {errorMsg && (
              <div style={{ background: '#FEF2F2', color: '#DC2626', padding: '12px', borderRadius: '8px', fontSize: '14px', border: '1px solid #FCA5A5' }}>
                {errorMsg}
              </div>
            )}
            {/* Name Field */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>Full Name</label>
              <div style={{ 
                display: 'flex', alignItems: 'center', gap: 12, 
                background: '#F8FAFC', border: '1px solid #E2E8F0', 
                borderRadius: 12, padding: '12px 16px',
                transition: 'all 0.2s'
              }}>
                <User size={18} color="#94A3B8" />
                <input 
                  type="text" required
                  placeholder="Jane Doe"
                  value={name} onChange={e => setName(e.target.value)}
                  style={{ border: 'none', background: 'transparent', fontSize: 14, width: '100%', color: '#0F172A', outline: 'none' }}
                />
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>Email Address</label>
              <div style={{ 
                display: 'flex', alignItems: 'center', gap: 12, 
                background: '#F8FAFC', border: '1px solid #E2E8F0', 
                borderRadius: 12, padding: '12px 16px',
                transition: 'all 0.2s'
              }}>
                <Mail size={18} color="#94A3B8" />
                <input 
                  type="email" required
                  placeholder="you@company.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                  style={{ border: 'none', background: 'transparent', fontSize: 14, width: '100%', color: '#0F172A', outline: 'none' }}
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 8 }}>Password</label>
              <div style={{ 
                display: 'flex', alignItems: 'center', gap: 12, 
                background: '#F8FAFC', border: '1px solid #E2E8F0', 
                borderRadius: 12, padding: '12px 16px',
                transition: 'all 0.2s'
              }}>
                <Lock size={18} color="#94A3B8" />
                <input 
                  type="password" required
                  placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                  style={{ border: 'none', background: 'transparent', fontSize: 14, width: '100%', color: '#0F172A', outline: 'none', letterSpacing: '2px' }}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button 
              type="submit" 
              disabled={isLoading || !email || !password || !name}
              style={{
                marginTop: 8,
                background: isLoading ? '#94A3B8' : 'linear-gradient(135deg, #06B6D4, #0891B2)',
                color: 'white', border: 'none', borderRadius: 12,
                padding: '14px', fontSize: 15, fontWeight: 600,
                cursor: isLoading || !email || !password || !name ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: '0 4px 14px rgba(6,182,212,0.25)',
                transition: 'all 0.2s transform 0.1s'
              }}
            >
              {isLoading ? 'Creating account...' : 'Create Account'}
              {!isLoading && <ArrowRight size={18} />}
            </button>
          </form>


          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', marginTop: 32 }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--cyan)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
          </p>
        </div>
      </div>

      {/* ── Right Side (Visual) ── */}
      <div style={{
        flex: 1.2,
        background: 'url(https://images.unsplash.com/photo-1544644181-1484b3f8c5b0?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80) center/cover no-repeat',
        position: 'relative',
        display: 'none'
      }} className="desktop-only text-container">
        {/* Gradient Overlay */}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(15,23,42,0.8), rgba(15,23,42,0.4))' }} />
        
        {/* Visual Content */}
        <div style={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '60px', color: 'white' }}>
          <div className="glass-panel" style={{ padding: '32px', maxWidth: 460, borderRadius: 24 }}>
            <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
              {[1,2,3,4,5].map(i => <Zap key={i} size={16} fill="#FDE047" color="#FDE047" />)}
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 16, lineHeight: 1.4 }}>
              "Planning our honeymoon was completely stress-free. The AI found hidden gems we never would have discovered otherwise! ✨"
            </h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#06B6D4', border: '2px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                MJ
              </div>
              <div>
                <p style={{ fontSize: 15, fontWeight: 600, margin: 0 }}>Michael &amp; Jessica</p>
                <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', margin: 0 }}>Newlyweds</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Basic responsive style */}
      <style>{`
        @media (min-width: 900px) {
          .desktop-only { display: block !important; }
        }
      `}</style>
    </div>
  )
}
