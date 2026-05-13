// frontend/src/components/ChatHistory.jsx
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../store/useStore';
import { queryAPI } from '../utils/api';

const s = {
  wrap: {
    display: 'flex', flexDirection: 'column', gap: '4px',
    padding: '8px 0', overflowY: 'auto', flex: 1
  },
  sectionLabel: {
    padding: '8px 12px 4px',
    fontSize: '10px', fontWeight: 700, textTransform: 'uppercase',
    letterSpacing: '1.2px', color: 'var(--text-3)'
  },
  item: {
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: '7px 12px', borderRadius: '8px', margin: '0 6px',
    cursor: 'pointer', background: 'none',
    border: '1px solid transparent', color: 'var(--text-2)',
    fontSize: '12.5px', textAlign: 'left', width: 'calc(100% - 12px)',
    transition: 'all 0.15s', fontFamily: 'inherit',
    overflow: 'hidden'
  },
  itemText: {
    flex: 1, overflow: 'hidden', textOverflow: 'ellipsis',
    whiteSpace: 'nowrap', fontSize: '12.5px'
  },
  itemDate: {
    fontSize: '10.5px', color: 'var(--text-3)', flexShrink: 0
  },
  itemCount: {
    background: 'var(--surface)', border: '1px solid var(--border)',
    borderRadius: '10px', fontSize: '10px', color: 'var(--text-3)',
    padding: '1px 6px', flexShrink: 0,
    fontFamily: "'DM Mono', monospace"
  },
  deleteBtn: {
    background: 'none', border: 'none', color: 'var(--text-3)',
    padding: '3px', borderRadius: '4px', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0, opacity: 0, transition: 'all 0.15s', fontSize: '12px'
  },
  empty: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', padding: '32px 16px', gap: '8px',
    color: 'var(--text-3)', fontSize: '13px', textAlign: 'center'
  },
  loading: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '24px', gap: '8px', color: 'var(--text-3)', fontSize: '13px'
  },
  spinner: {
    width: '14px', height: '14px',
    border: '2px solid var(--border)',
    borderTopColor: 'var(--accent)',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    flexShrink: 0
  }
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d < 7) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function ChatHistory({ onSelectSession, activeSessionId }) {
  const { t } = useTranslation();
  const { sessionId: currentSessionId, clearChat, setSessionId } = useStore();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hoveredId, setHoveredId] = useState(null);

  useEffect(() => {
    setLoading(true);
    queryAPI.getSessions()
      .then(r => setSessions(r.data?.sessions || r.data || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, [currentSessionId]);

  const handleDelete = async (e, sessId) => {
    e.stopPropagation();
    try {
      await queryAPI.deleteSession(sessId);
      setSessions(prev => prev.filter(s => s.sessionId !== sessId));
    } catch {
      // silently fail if MongoDB not connected
    }
  };

  const handleSelect = (sess) => {
    if (onSelectSession) onSelectSession(sess);
  };

  // Group by today / yesterday / older
  const today = new Date(); today.setHours(0,0,0,0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);

  const groups = { 'Today': [], 'Yesterday': [], 'Earlier': [] };
  sessions.forEach(sess => {
    const d = new Date(sess.lastActivity || sess.createdAt);
    if (d >= today) groups['Today'].push(sess);
    else if (d >= yesterday) groups['Yesterday'].push(sess);
    else groups['Earlier'].push(sess);
  });

  if (loading) {
    return (
      <div style={s.loading}>
        <div style={s.spinner} />
        <span>Loading history...</span>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div style={s.empty}>
        <span style={{ fontSize: '28px', opacity: 0.4 }}>🕘</span>
        <p>No sessions yet</p>
        <p style={{ fontSize: '11px', opacity: 0.6 }}>Your chat history will appear here</p>
      </div>
    );
  }

  return (
    <div style={s.wrap}>
      {Object.entries(groups).map(([label, items]) => {
        if (!items.length) return null;
        return (
          <div key={label}>
            <div style={s.sectionLabel}>{label}</div>
            {items.map(sess => {
              const isActive = sess.sessionId === (activeSessionId || currentSessionId);
              return (
                <button
                  key={sess.sessionId}
                  style={{
                    ...s.item,
                    background: isActive ? 'rgba(59,130,246,0.1)' : hoveredId === sess.sessionId ? 'var(--surface)' : 'none',
                    borderColor: isActive ? 'rgba(59,130,246,0.25)' : 'transparent',
                    color: isActive ? 'var(--accent)' : hoveredId === sess.sessionId ? 'var(--text-0)' : 'var(--text-2)'
                  }}
                  onClick={() => handleSelect(sess)}
                  onMouseEnter={() => setHoveredId(sess.sessionId)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  {/* Icon */}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                    width="13" height="13" style={{ flexShrink: 0, opacity: 0.6 }}>
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>

                  {/* Title */}
                  <span style={s.itemText}>
                    {sess.title || sess.lastQuery?.slice(0, 50) || 'Untitled session'}
                  </span>

                  {/* Message count */}
                  {sess.messageCount > 0 && (
                    <span style={s.itemCount}>{sess.messageCount}</span>
                  )}

                  {/* Time */}
                  <span style={s.itemDate}>{timeAgo(sess.lastActivity || sess.createdAt)}</span>

                  {/* Delete */}
                  <button
                    style={{
                      ...s.deleteBtn,
                      opacity: hoveredId === sess.sessionId ? 1 : 0
                    }}
                    onClick={e => handleDelete(e, sess.sessionId)}
                    title="Delete session"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      width="12" height="12">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                  </button>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
