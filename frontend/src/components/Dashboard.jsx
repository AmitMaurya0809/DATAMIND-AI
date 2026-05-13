import { useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import ChartGrid from './ChartGrid';
import KPICards from './KPICards';
import InsightPanel from './InsightPanel';
import useStore from '../store/useStore';

export default function Dashboard({ messages, onFollowUp }) {
  const { t } = useTranslation();
  const bottomRef = useRef(null);
  const { sqlVisible, setSqlVisible } = useStore();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {messages.map((msg, i) => (
        <div key={msg.id || i} className="fade-in" style={{ animationDelay: `${i * 0.05}s` }}>
          {msg.role === 'user' && <UserMessage message={msg} />}
          {msg.role === 'assistant' && (
            <AssistantMessage
              message={msg}
              onFollowUp={onFollowUp}
              sqlVisible={sqlVisible}
              setSqlVisible={setSqlVisible}
              t={t}
            />
          )}
          {msg.role === 'error' && <ErrorMessage message={msg} />}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}

function UserMessage({ message }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
      <div style={{
        maxWidth: '70%', background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
        borderRadius: '16px 16px 4px 16px', padding: '12px 16px',
        color: '#fff', fontSize: '14.5px', lineHeight: 1.5,
        boxShadow: '0 4px 16px rgba(59,130,246,0.25)'
      }}>
        {message.inputType === 'voice' && <span style={{ marginRight: '6px', opacity: 0.8 }}>🎙️</span>}
        {message.content}
      </div>
    </div>
  );
}

function AssistantMessage({ message, onFollowUp, sqlVisible, setSqlVisible, t }) {
  const exportCSV = () => {
    if (!message.data?.length) return;
    const keys = Object.keys(message.data[0]);
    const csv = [keys.join(','), ...message.data.map(r => keys.map(k => `"${r[k] ?? ''}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'datamind-export.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', gap: '12px' }}>
      {/* Avatar */}
      <div style={{
        width: 36, height: 36, borderRadius: '10px', flexShrink: 0, marginTop: 4,
        background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '16px', boxShadow: '0 2px 8px rgba(59,130,246,0.3)'
      }}>🧠</div>

      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Summary */}
        {message.content && (
          <div style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: '16px 16px 16px 4px', padding: '14px 16px',
            marginBottom: '1rem', fontSize: '14.5px', lineHeight: 1.6,
            color: 'var(--text)'
          }}>
            {message.content}
          </div>
        )}

        {/* KPIs */}
        {message.kpis?.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <KPICards kpis={message.kpis} />
          </div>
        )}

        {/* Charts */}
        {message.charts?.length > 0 && message.data?.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <ChartGrid charts={message.charts} data={message.data} />
          </div>
        )}

        {/* Insights */}
        {message.insights?.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <InsightPanel insights={message.insights} />
          </div>
        )}

        {/* Follow-ups */}
        {message.followUps?.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ fontSize: '12px', color: 'var(--text3)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 600 }}>
              💬 {t('followUps')}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {message.followUps.map((q, i) => (
                <button key={i} onClick={() => onFollowUp(q)}
                  style={{
                    background: 'var(--surface)', border: '1px solid var(--border)',
                    color: 'var(--text2)', padding: '6px 14px', borderRadius: '20px',
                    fontSize: '13px', cursor: 'pointer', transition: 'all 0.15s'
                  }}
                  onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
                  onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text2)'; }}
                >{q}</button>
              ))}
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {message.sql && (
            <button onClick={() => setSqlVisible(!sqlVisible)}
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                color: 'var(--text3)', padding: '5px 12px', borderRadius: '8px',
                fontSize: '12px', cursor: 'pointer', fontFamily: 'monospace'
              }}>
              {sqlVisible ? '▼' : '▶'} SQL
            </button>
          )}
          {message.data?.length > 0 && (
            <button onClick={exportCSV}
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                color: 'var(--text3)', padding: '5px 12px', borderRadius: '8px',
                fontSize: '12px', cursor: 'pointer'
              }}>📥 Export CSV</button>
          )}
          {message.rowCount > 0 && (
            <span style={{ fontSize: '12px', color: 'var(--text3)', padding: '5px 12px' }}>
              📊 {message.rowCount} {t('rows')}
            </span>
          )}
        </div>

        {/* SQL Viewer */}
        {sqlVisible && message.sql && (
          <div style={{
            marginTop: '8px', background: '#0d1117', border: '1px solid var(--border)',
            borderRadius: '10px', padding: '1rem', overflow: 'auto'
          }}>
            <pre style={{ fontSize: '13px', color: '#a5d6ff', fontFamily: 'JetBrains Mono, monospace', margin: 0, whiteSpace: 'pre-wrap' }}>
              {message.sql}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}

function ErrorMessage({ message }) {
  return (
    <div style={{ display: 'flex', gap: '12px' }}>
      <div style={{
        width: 36, height: 36, borderRadius: '10px', flexShrink: 0,
        background: 'rgba(239,68,68,0.2)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', fontSize: '16px'
      }}>⚠️</div>
      <div style={{
        background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
        borderRadius: '12px', padding: '12px 16px', color: '#fca5a5',
        fontSize: '14px', lineHeight: 1.5
      }}>
        <strong>Cannot Answer:</strong> {message.content}
      </div>
    </div>
  );
}
