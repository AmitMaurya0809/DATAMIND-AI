// frontend/src/components/Sidebar.jsx
// Shows correct active data source (Demo vs CSV) in sidebar

import { useEffect, useState } from 'react';
import axios from 'axios';
import useStore from '../store/useStore';

const API = import.meta.env.VITE_API_URL || '';

const DEMO_SESSIONS = [
  { sessionId: 'demo-1', title: 'Monthly Sales by Region',   lastActivity: new Date(Date.now() - 3600000),   messageCount: 4 },
  { sessionId: 'demo-2', title: 'Product Performance Q3',    lastActivity: new Date(Date.now() - 86400000),  messageCount: 7 },
  { sessionId: 'demo-3', title: 'Employee Analytics',        lastActivity: new Date(Date.now() - 172800000), messageCount: 3 },
];

export default function Sidebar() {
  const {
    sidebarOpen, clearChat, sessions, setSessions,
    dataSource, csvFilename, csvColumns,
    setDataSource, clearCsvData,
  } = useStore();

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`${API}/api/history/sessions`);
        setSessions(data.sessions?.length ? data.sessions : DEMO_SESSIONS);
      } catch {
        setSessions(DEMO_SESSIONS);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (!sidebarOpen) return null;

  const timeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return Math.floor(diff / 86400000) + 'd ago';
  };

  const srcBase = {
    padding: '9px 12px',
    borderRadius: '10px',
    border: '1px solid transparent',
    cursor: 'pointer',
    display: 'flex', alignItems: 'center', gap: '9px',
    marginBottom: '6px',
    transition: 'all 0.15s',
    fontSize: '13px',
  };

  const srcActive = {
    ...srcBase,
    background: 'rgba(59,130,246,0.12)',
    border: '1px solid rgba(59,130,246,0.3)',
  };

  const srcInactive = {
    ...srcBase,
    background: 'var(--surface)',
    border: '1px solid var(--border)',
  };

  return (
    <aside style={{
      width: '240px', minWidth: '240px',
      background: 'var(--bg2)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', overflow: 'hidden',
    }}>
      {/* Logo */}
      <div style={{
        padding: '16px', borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: '10px',
          background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '16px', fontWeight: 800, flexShrink: 0,
        }}>🧠</div>
        <div>
          <div style={{ fontWeight: 800, fontSize: '15px', lineHeight: 1.2 }}>DataMind AI</div>
          <div style={{ fontSize: '11px', color: 'var(--text3)' }}>BI Dashboard</div>
        </div>
      </div>

      {/* New Chat */}
      <div style={{ padding: '12px', flexShrink: 0 }}>
        <button
          onClick={clearChat}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))',
            border: '1px solid var(--border)', color: 'var(--text)',
            borderRadius: '10px', padding: '10px',
            fontWeight: 600, fontSize: '13.5px', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            transition: 'all 0.15s',
          }}
          onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent)'}
          onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
        >
          <span style={{ fontSize: '15px' }}>✦</span> New Dashboard
        </button>
      </div>

      {/* ── Data Sources ── */}
      <div style={{ padding: '0 12px 8px', flexShrink: 0 }}>
        <div style={{
          fontSize: '10px', color: 'var(--text3)', textTransform: 'uppercase',
          letterSpacing: '1px', marginBottom: '8px', fontWeight: 600,
        }}>Data Sources</div>

        {/* Demo Dataset */}
        <div
          style={dataSource === 'demo' ? srcActive : srcInactive}
          onClick={() => { clearCsvData(); clearChat(); }}
        >
          <span style={{ fontSize: '18px', flexShrink: 0 }}>🎯</span>
          <div style={{ minWidth: 0 }}>
            <div style={{
              fontWeight: 600,
              color: dataSource === 'demo' ? 'var(--accent)' : 'var(--text)',
              fontSize: '12.5px',
            }}>Demo Dataset</div>
            <div style={{ fontSize: '10.5px', color: 'var(--text3)' }}>Sales · Products · HR</div>
          </div>
          {dataSource === 'demo' && (
            <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--accent)', fontWeight: 700, flexShrink: 0 }}>
              ACTIVE
            </span>
          )}
        </div>

        {/* Uploaded CSV (shown only when one is loaded) */}
        {csvFilename && (
          <div
            style={dataSource === 'csv' ? srcActive : srcInactive}
            onClick={() => setDataSource('csv')}
          >
            <span style={{ fontSize: '18px', flexShrink: 0 }}>📊</span>
            <div style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
              <div style={{
                fontWeight: 600,
                color: dataSource === 'csv' ? 'var(--green)' : 'var(--text)',
                fontSize: '12.5px',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{csvFilename}</div>
              <div style={{ fontSize: '10.5px', color: 'var(--text3)' }}>
                {csvColumns?.length ? `${csvColumns.length} cols` : 'Your uploaded CSV'}
              </div>
            </div>
            {dataSource === 'csv' && (
              <span style={{ marginLeft: 'auto', fontSize: '10px', color: 'var(--green)', fontWeight: 700, flexShrink: 0 }}>
                ACTIVE
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Recent Sessions ── */}
      <div style={{ flex: 1, overflow: 'auto', padding: '0 12px' }}>
        <div style={{
          fontSize: '10px', color: 'var(--text3)', textTransform: 'uppercase',
          letterSpacing: '1px', marginBottom: '8px', fontWeight: 600,
        }}>Recent Sessions</div>

        {loading ? (
          [1, 2, 3].map(i => (
            <div key={i} style={{
              height: '50px', borderRadius: '8px', marginBottom: '6px',
              background: 'var(--surface)', animation: 'pulse 1.5s ease infinite',
            }} />
          ))
        ) : (
          sessions.map((s, i) => (
            <div
              key={i}
              style={{
                padding: '9px 12px', borderRadius: '8px', cursor: 'pointer',
                marginBottom: '4px', transition: 'all 0.15s',
                border: '1px solid transparent',
              }}
              onMouseOver={e => { e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.borderColor = 'var(--border)'; }}
              onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'transparent'; }}
            >
              <div style={{
                fontSize: '12.5px', fontWeight: 500, color: 'var(--text)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                marginBottom: '2px',
              }}>
                {s.title || 'New Dashboard'}
              </div>
              <div style={{ display: 'flex', gap: '8px', fontSize: '11px', color: 'var(--text3)' }}>
                <span>{timeAgo(s.lastActivity)}</span>
                {s.messageCount > 0 && <span>· {s.messageCount} msgs</span>}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div style={{
        padding: '12px', borderTop: '1px solid var(--border)',
        flexShrink: 0, fontSize: '11px', color: 'var(--text3)', textAlign: 'center',
        lineHeight: 1.6,
      }}>
        Powered by Groq AI<br />
        <span style={{ opacity: 0.5 }}>DataMind v1.0 — Production Ready</span>
      </div>
    </aside>
  );
}
