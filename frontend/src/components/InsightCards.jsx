// frontend/src/components/InsightCards.jsx
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

const ICONS = ['💡', '📌', '🔍', '⚡', '🎯', '📊', '🔮', '✨'];
const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#f97316', '#a855f7'];

export default function InsightCards({ insights }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(true);
  const [copied, setCopied] = useState(null);

  if (!insights?.length) return null;

  const handleCopy = (text, i) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(i);
      setTimeout(() => setCopied(null), 1500);
    });
  };

  return (
    <div style={{
      borderTop: '1px solid var(--border)',
      background: 'var(--bg-3, #111827)'
    }}>
      {/* Header toggle */}
      <button
        onClick={() => setExpanded(e => !e)}
        style={{
          width: '100%',
          display: 'flex', alignItems: 'center', gap: '8px',
          padding: '12px 20px',
          background: 'none', border: 'none',
          color: 'var(--text-2)', fontSize: '12px',
          fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px',
          cursor: 'pointer', fontFamily: 'inherit',
          borderBottom: expanded ? '1px solid var(--border)' : 'none',
          transition: 'color 0.15s'
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          width="13" height="13">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span style={{ flex: 1, textAlign: 'left' }}>
          {t('insights', 'AI Insights')}
        </span>
        <span style={{
          background: 'rgba(59,130,246,0.15)', color: 'var(--accent, #3b82f6)',
          border: '1px solid rgba(59,130,246,0.25)',
          padding: '1px 8px', borderRadius: '12px',
          fontSize: '11px', fontFamily: "'DM Mono', monospace"
        }}>
          {insights.length}
        </span>
        <svg
          viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          width="14" height="14"
          style={{ transform: expanded ? 'rotate(0deg)' : 'rotate(-90deg)', transition: 'transform 0.2s' }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Insight grid */}
      {expanded && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '8px',
          padding: '14px 20px 16px'
        }}>
          {insights.map((insight, i) => (
            <div
              key={i}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: '10px',
                background: 'var(--surface, #1a2540)',
                border: '1px solid var(--border, #243047)',
                borderLeft: `3px solid ${COLORS[i % COLORS.length]}`,
                borderRadius: '8px', padding: '11px 13px',
                transition: 'border-color 0.15s, box-shadow 0.15s',
                cursor: 'default',
                animation: `fadeIn 0.3s ease ${i * 0.07}s both`
              }}
              onMouseEnter={e => {
                e.currentTarget.style.boxShadow = `0 0 0 1px ${COLORS[i % COLORS.length]}44`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              {/* Icon */}
              <span style={{ fontSize: '16px', flexShrink: 0, marginTop: '1px' }}>
                {ICONS[i % ICONS.length]}
              </span>

              {/* Text */}
              <p style={{
                fontSize: '13px', color: 'var(--text-1, #94a3b8)',
                lineHeight: '1.55', flex: 1, margin: 0
              }}>
                {insight}
              </p>

              {/* Copy button */}
              <button
                onClick={() => handleCopy(insight, i)}
                title="Copy insight"
                style={{
                  background: 'none', border: 'none',
                  color: copied === i ? 'var(--accent-3, #10b981)' : 'var(--text-3, #475569)',
                  cursor: 'pointer', padding: '2px', borderRadius: '4px',
                  flexShrink: 0, transition: 'color 0.15s', marginTop: '1px'
                }}
              >
                {copied === i ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
