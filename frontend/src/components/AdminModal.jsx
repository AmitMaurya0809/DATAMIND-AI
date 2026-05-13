// ================================================================
// components/AdminModal.jsx
// Shows when AI generates a dangerous SQL command (DROP/DELETE etc)
// User must enter admin username + password to proceed
// ================================================================
import { useState } from 'react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || '';

export default function AdminModal({ sql, blockedCommand, sessionId, onSuccess, onCancel }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data } = await axios.post(`${API}/api/query/admin-execute`, {
        sql, sessionId,
        adminUsername: username,
        adminPassword: password,
      });

      if (data.success) {
        onSuccess(data);
      } else {
        setError(data.error || 'Execution failed');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)',
      zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem',
    }}>
      <div style={{
        background: '#0c1322', border: '2px solid rgba(239,68,68,0.4)',
        borderRadius: '16px', padding: '28px',
        width: '100%', maxWidth: '460px',
      }}>
        {/* Warning header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>⚠️</div>
          <h3 style={{ color: '#fca5a5', fontWeight: 700, fontSize: '18px', marginBottom: '8px' }}>
            Dangerous Operation Detected
          </h3>
          <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: 1.6 }}>
            The AI generated a <strong style={{ color: '#f87171' }}>{blockedCommand}</strong> command.
            This can permanently modify or delete your data.
            Enter admin credentials to proceed or cancel to abort.
          </p>
        </div>

        {/* SQL preview */}
        <div style={{
          background: '#060b14', border: '1px solid rgba(239,68,68,0.2)',
          borderRadius: '8px', padding: '12px', marginBottom: '20px',
        }}>
          <p style={{ fontSize: '11px', color: '#ef4444', fontWeight: 600, marginBottom: '6px' }}>
            BLOCKED SQL:
          </p>
          <pre style={{
            fontSize: '12px', color: '#7d94b5', overflowX: 'auto',
            fontFamily: 'monospace', margin: 0, lineHeight: 1.6,
          }}>{sql}</pre>
        </div>

        {/* Admin form */}
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '12px', color: '#4a5e78', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
              Admin Username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="admin"
              required
              style={{
                width: '100%', padding: '10px 14px',
                background: '#0f1929', border: '1px solid #1c2d42',
                borderRadius: '8px', color: '#eef4ff',
                fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '12px', color: '#4a5e78', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
              Admin Password
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
              style={{
                width: '100%', padding: '10px 14px',
                background: '#0f1929', border: '1px solid #1c2d42',
                borderRadius: '8px', color: '#eef4ff',
                fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                fontFamily: 'inherit',
              }}
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '8px', padding: '10px', marginBottom: '16px',
              color: '#fca5a5', fontSize: '13px',
            }}>
              ❌ {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={onCancel}
              style={{
                flex: 1, padding: '12px',
                background: '#1c2d42', border: '1px solid #253550',
                borderRadius: '10px', color: '#94a3b8',
                fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Cancel (Safe)
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                flex: 1, padding: '12px',
                background: loading ? '#2a1515' : 'rgba(239,68,68,0.2)',
                border: '1px solid rgba(239,68,68,0.4)',
                borderRadius: '10px', color: '#f87171',
                fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {loading ? '⏳ Verifying...' : `⚠️ Execute ${blockedCommand}`}
            </button>
          </div>
        </form>

        <p style={{ textAlign: 'center', color: '#2a3a50', fontSize: '11px', marginTop: '16px' }}>
          Default admin credentials are set in your backend .env file
        </p>
      </div>
    </div>
  );
}
