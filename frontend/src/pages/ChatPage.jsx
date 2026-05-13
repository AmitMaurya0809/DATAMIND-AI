// frontend/src/pages/ChatPage.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../store/useStore';
import { queryAPI } from '../utils/api';
import useSocket from '../hooks/useSocket';
import QueryBar from '../components/QueryBar';
import Dashboard from '../components/Dashboard';
import FileUpload from '../components/FileUpload';
import WelcomeScreen from '../components/WelcomeScreen';
import ProgressBar from '../components/ProgressBar';

const styles = {
  page: { display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-0, #07091a)', overflow: 'hidden' },
  header: { background: 'var(--bg-1, #0c1322)', borderBottom: '1px solid var(--border, #1e2d45)', padding: '14px 24px', flexShrink: 0 },
  headerInner: { display: 'flex', alignItems: 'center', gap: '12px' },
  headerTitle: { fontFamily: "'DM Sans', sans-serif", fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-0, #eef2ff)', display: 'flex', alignItems: 'center', gap: '8px' },
  headerMeta: { fontSize: '12px', color: 'var(--text-3, #475569)', background: 'var(--surface, #1a2540)', padding: '3px 10px', borderRadius: '20px', border: '1px solid var(--border, #1e2d45)' },
  content: { flex: 1, overflowY: 'auto', padding: '0 0 12px' },
  messageList: { display: 'flex', flexDirection: 'column', gap: '0', padding: '16px 0' },
  userMsgWrap: { display: 'flex', justifyContent: 'flex-end', padding: '4px 24px', marginBottom: '4px' },
  userBubble: {
    display: 'flex', alignItems: 'flex-start', gap: '10px',
    flexDirection: 'row-reverse', maxWidth: '70%'
  },
  userIcon: {
    width: '32px', height: '32px', background: 'var(--accent, #3b82f6)',
    color: '#fff', borderRadius: '50%', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    fontSize: '13px', fontWeight: 700, flexShrink: 0
  },
  userText: {
    background: 'var(--surface-3, #253550)',
    border: '1px solid var(--border-2, #253550)',
    borderRadius: '16px 16px 4px 16px',
    padding: '10px 16px', fontSize: '14px',
    color: 'var(--text-0, #eef2ff)', lineHeight: '1.5'
  },
  assistantMsgWrap: { padding: '4px 24px', marginBottom: '8px' },
  errorCard: {
    display: 'flex', alignItems: 'flex-start', gap: '12px',
    background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
    borderRadius: '10px', padding: '14px 18px', maxWidth: '600px', marginTop: '8px'
  },
  errorIcon: { color: 'var(--red, #ef4444)', fontSize: '18px', flexShrink: 0 },
  errorText: { color: 'var(--text-1, #94a3b8)', fontSize: '14px', lineHeight: '1.5', margin: 0 },
  followUps: { marginTop: '10px', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' },
  followUpBtn: {
    background: 'var(--surface, #1a2540)', border: '1px solid var(--border, #1e2d45)',
    color: 'var(--text-1, #94a3b8)', padding: '5px 12px', borderRadius: '20px',
    fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s'
  },
  loadingCard: { padding: '8px 24px', marginTop: '8px' },
  inputArea: { flexShrink: 0, background: 'var(--bg-1, #0c1322)', borderTop: '1px solid var(--border, #1e2d45)', padding: '12px 24px 16px' },
  uploadArea: { marginBottom: '10px' },
  hint: { fontSize: '11.5px', color: 'var(--text-3, #475569)', textAlign: 'center', marginTop: '8px', lineHeight: 1.4 }
};

export default function ChatPage() {
  const { t } = useTranslation();
  const {
    sessionId, language, uploadedFile,
    messages, addMessage,
    isLoading, loadingStep, loadingPct, setLoading,
    setCurrentDashboard, demoMode,
  } = useStore();

  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  useSocket(sessionId, (data) => {
    setLoading(true, data.message || data.label, data.pct);
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleQuery = async (query) => {
    if (!query.trim() || isLoading) return;
    setError(null);
    setLoading(true, 'Starting analysis...', 5);
    addMessage({ role: 'user', content: query });

    try {
      const res = await queryAPI.submit({
        query,
        sessionId,
        language,
        dataSource: uploadedFile ? 'csv' : 'demo',
        inputType: 'text',
      });

      const data = res.data;

      if (!data.canAnswer) {
        setError(data.error || 'Could not answer this question.');
        addMessage({
          role: 'assistant',
          content: data.error || 'Could not answer this question.',
          isError: true,
          suggestedFollowUps: data.suggestedFollowUps || [],
        });
      } else {
        setCurrentDashboard(data);
        addMessage({ role: 'assistant', content: data.summary || '', dashboard: data });
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Connection failed. Is the backend running on port 4000?';
      setError(msg);
      addMessage({ role: 'assistant', content: msg, isError: true });
    } finally {
      setLoading(false, null, 0);
    }
  };

  const hasMessages = messages.length > 0;

  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <h1 style={styles.headerTitle}>
            {uploadedFile
              ? <><span>📊</span> {uploadedFile.filename || uploadedFile.fileName}</>
              : <><span style={{ color: 'var(--accent, #3b82f6)' }}>✦</span> DataMind AI</>
            }
          </h1>
          {uploadedFile && (
            <span style={styles.headerMeta}>
              {uploadedFile.rowCount?.toLocaleString()} rows · {uploadedFile.columns?.length} cols
            </span>
          )}
          {demoMode && !uploadedFile && (
            <span style={{ ...styles.headerMeta, color: 'var(--accent, #3b82f6)' }}>
              🎯 Demo Dataset
            </span>
          )}
        </div>
      </header>

      {/* Messages */}
      <div style={styles.content}>
        {!hasMessages ? (
          <WelcomeScreen onQuery={handleQuery} />
        ) : (
          <div style={styles.messageList}>
            {messages.map((msg, i) => (
              <div key={msg.id || i}>
                {msg.role === 'user' ? (
                  <div style={styles.userMsgWrap}>
                    <div style={styles.userBubble}>
                      <div style={styles.userIcon}>Q</div>
                      <p style={styles.userText}>{msg.content}</p>
                    </div>
                  </div>
                ) : msg.isError ? (
                  <div style={styles.assistantMsgWrap}>
                    <div style={styles.errorCard}>
                      <span style={styles.errorIcon}>⚠️</span>
                      <div>
                        <p style={styles.errorText}>{msg.content}</p>
                        {msg.suggestedFollowUps?.length > 0 && (
                          <div style={styles.followUps}>
                            <span style={{ fontSize: '12px', color: 'var(--text-3)' }}>Try instead:</span>
                            {msg.suggestedFollowUps.map((q, j) => (
                              <button key={j} style={styles.followUpBtn}
                                onClick={() => handleQuery(q)}
                                onMouseOver={e => { e.target.style.background = 'var(--accent)'; e.target.style.color = '#fff'; }}
                                onMouseOut={e => { e.target.style.background = 'var(--surface)'; e.target.style.color = 'var(--text-1)'; }}
                              >{q}</button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : msg.dashboard ? (
                  <div style={styles.assistantMsgWrap}>
                    <Dashboard data={msg.dashboard} onFollowUp={handleQuery} />
                  </div>
                ) : null}
              </div>
            ))}

            {isLoading && (
              <div style={styles.loadingCard}>
                <ProgressBar step={loadingStep} pct={loadingPct} />
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div style={styles.inputArea}>
        <div style={styles.uploadArea}>
          <FileUpload />
        </div>
        <QueryBar onSubmit={handleQuery} isLoading={isLoading} />
        <p style={styles.hint}>
          {uploadedFile
            ? `Querying: ${uploadedFile.filename || uploadedFile.fileName} · Voice input supported · Shift+Enter for new line`
            : 'Running on demo dataset (Sales + HR + Products) · Upload CSV for your data · Voice enabled'}
        </p>
      </div>
    </div>
  );
}
