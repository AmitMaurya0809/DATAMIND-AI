import { useState } from 'react';

export default function InsightPanel({ insights }) {
  const [expanded, setExpanded] = useState(true);
  if (!insights?.length) return null;

  return (
    <div style={{
      background: 'rgba(59,130,246,0.05)',
      border: '1px solid rgba(59,130,246,0.2)',
      borderRadius: '12px', overflow: 'hidden'
    }}>
      <button onClick={() => setExpanded(!expanded)} style={{
        width: '100%', background: 'none', border: 'none',
        padding: '12px 16px', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', cursor: 'pointer', color: 'var(--text)'
      }}>
        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          💡 AI Insights
          <span style={{ background: 'rgba(59,130,246,0.2)', color: 'var(--accent)', padding: '1px 8px', borderRadius: '10px', fontSize: '11px' }}>
            {insights.length}
          </span>
        </span>
        <span style={{ color: 'var(--text3)', fontSize: '14px' }}>{expanded ? '▼' : '▶'}</span>
      </button>

      {expanded && (
        <div style={{ padding: '0 16px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {insights.map((insight, i) => (
            <div key={i} style={{
              display: 'flex', gap: '10px', alignItems: 'flex-start',
              padding: '8px 12px', background: 'var(--surface)',
              borderRadius: '8px', fontSize: '13.5px', lineHeight: 1.5
            }}>
              <span style={{ color: 'var(--accent)', flexShrink: 0, fontSize: '14px', marginTop: '1px' }}>◆</span>
              <span style={{ color: 'var(--text)' }}>{insight}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
