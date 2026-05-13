// frontend/src/pages/AuthPage.jsx
// Login / Register page for DataMind AI
// Usage: import AuthPage from "./pages/AuthPage";
//        { !isAuthenticated ? <AuthPage onAuth={handleAuth} /> : <MainApp /> }

import { useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || '';

export default function AuthPage({ onAuth }) {
  const [mode, setMode]         = useState('login');   // 'login' | 'register'
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [name, setName]         = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [hover, setHover]       = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload  = mode === 'login'
        ? { email, password }
        : { name, email, password };

      const { data } = await axios.post(`${API}${endpoint}`, payload);

      if (data.token) {
        localStorage.setItem('dm_token', data.token);
        localStorage.setItem('dm_user',  JSON.stringify(data.user || { email }));
      }
      if (onAuth) onAuth(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Guest / demo bypass ──────────────────────────────────────────────────
  const handleGuestLogin = () => {
    if (onAuth) onAuth({ guest: true, user: { email: 'guest@datamind.ai', name: 'Guest' } });
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg, #060b14)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      fontFamily: "'Inter', 'Calibri', sans-serif",
    }}>
      {/* Background grid pattern */}
      <div style={{
        position: 'fixed', inset: 0, opacity: 0.04,
        backgroundImage: 'linear-gradient(rgba(59,130,246,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.5) 1px, transparent 1px)',
        backgroundSize: '50px 50px',
        pointerEvents: 'none',
      }} />

      <div style={{
        width: '100%',
        maxWidth: '420px',
        position: 'relative',
        zIndex: 1,
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: 64, height: 64, borderRadius: '18px',
            background: 'linear-gradient(135deg, #2563EB, #7C3AED)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '28px', margin: '0 auto 1rem',
            boxShadow: '0 8px 32px rgba(37,99,235,0.35)',
          }}>🧠</div>
          <h1 style={{
            fontSize: '1.75rem', fontWeight: 800, color: '#F0F4FF',
            margin: '0 0 0.4rem',
          }}>DataMind AI</h1>
          <p style={{ color: '#64748B', fontSize: '14px', margin: 0 }}>
            Conversational BI — ask your data anything
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: '#0F1929',
          border: '1px solid #1C2D42',
          borderRadius: '16px',
          padding: '2rem',
          boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        }}>
          {/* Mode tabs */}
          <div style={{
            display: 'flex', gap: '4px',
            background: '#060B14',
            borderRadius: '10px',
            padding: '4px',
            marginBottom: '1.5rem',
          }}>
            {['login', 'register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }}
                style={{
                  flex: 1, padding: '8px',
                  borderRadius: '8px', border: 'none',
                  background: mode === m ? '#1E3A5F' : 'transparent',
                  color: mode === m ? '#60A5FA' : '#64748B',
                  fontSize: '13.5px', fontWeight: mode === m ? 600 : 400,
                  cursor: 'pointer', transition: 'all 0.15s',
                  textTransform: 'capitalize',
                }}>
                {m === 'login' ? '🔑 Sign In' : '✨ Sign Up'}
              </button>
            ))}
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: '8px',
              padding: '10px 14px',
              marginBottom: '1rem',
              fontSize: '13px',
              color: '#FCA5A5',
            }}>⚠️ {error}</div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Name field (register only) */}
            {mode === 'register' && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your name"
                  required
                  style={inputStyle}
                  onFocus={e => e.target.style.borderColor = '#3B82F6'}
                  onBlur={e => e.target.style.borderColor = '#1C2D42'}
                />
              </div>
            )}

            {/* Email */}
            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle}>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3B82F6'}
                onBlur={e => e.target.style.borderColor = '#1C2D42'}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={labelStyle}>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Min 6 characters' : '••••••••'}
                required
                minLength={6}
                style={inputStyle}
                onFocus={e => e.target.style.borderColor = '#3B82F6'}
                onBlur={e => e.target.style.borderColor = '#1C2D42'}
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '12px',
                background: loading ? '#1E3A5F' : 'linear-gradient(135deg, #2563EB, #7C3AED)',
                border: 'none', borderRadius: '10px',
                color: loading ? '#64748B' : '#FFFFFF',
                fontSize: '15px', fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s',
                marginBottom: '1rem',
              }}
              onMouseOver={e => { if (!loading) e.target.style.opacity = '0.9'; }}
              onMouseOut={e => { e.target.style.opacity = '1'; }}
            >
              {loading ? '⏳ Please wait...' : mode === 'login' ? '🚀 Sign In' : '✨ Create Account'}
            </button>
          </form>

          {/* Divider */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            margin: '0 0 1rem',
          }}>
            <div style={{ flex: 1, height: 1, background: '#1C2D42' }} />
            <span style={{ color: '#475569', fontSize: '12px' }}>or</span>
            <div style={{ flex: 1, height: 1, background: '#1C2D42' }} />
          </div>

          {/* Guest / demo button */}
          <button
            onClick={handleGuestLogin}
            style={{
              width: '100%', padding: '11px',
              background: '#0F1929',
              border: '1px solid #1C2D42',
              borderRadius: '10px',
              color: '#94A3B8',
              fontSize: '14px', fontWeight: 500,
              cursor: 'pointer', transition: 'all 0.15s',
            }}
            onMouseOver={e => {
              e.currentTarget.style.borderColor = '#334155';
              e.currentTarget.style.color = '#E2E8F0';
            }}
            onMouseOut={e => {
              e.currentTarget.style.borderColor = '#1C2D42';
              e.currentTarget.style.color = '#94A3B8';
            }}
          >
            🎯 Continue with Demo Data (no login needed)
          </button>
        </div>

        {/* Footer note */}
        <p style={{
          textAlign: 'center', marginTop: '1.25rem',
          fontSize: '12px', color: '#334155',
        }}>
          Built with React · Node.js · Groq AI · MySQL
        </p>
      </div>
    </div>
  );
}

// ── Shared styles ─────────────────────────────────────────────────────────
const labelStyle = {
  display: 'block',
  fontSize: '12.5px',
  fontWeight: 500,
  color: '#94A3B8',
  marginBottom: '6px',
};

const inputStyle = {
  width: '100%',
  padding: '10px 14px',
  background: '#060B14',
  border: '1px solid #1C2D42',
  borderRadius: '8px',
  color: '#E2E8F0',
  fontSize: '14px',
  outline: 'none',
  transition: 'border-color 0.15s',
  boxSizing: 'border-box',
};
