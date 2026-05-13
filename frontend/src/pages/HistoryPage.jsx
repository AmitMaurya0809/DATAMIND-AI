// frontend/src/pages/HistoryPage.jsx
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../store/useStore';
import { queryAPI } from '../utils/api';
import Dashboard from '../components/Dashboard';
import s from './HistoryPage.module.css';

export default function HistoryPage() {
  const { t } = useTranslation();
  const { sessionId } = useStore();
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  useEffect(() => {
    queryAPI.getSessions()
      .then((r) => setSessions(r.data))
      .catch(() => {});
  }, []);

  const loadSession = async (sess) => {
    setSelectedSession(sess);
    setLoadingMsgs(true);
    try {
      const r = await queryAPI.getHistory(sess.sessionId);
      setMessages(r.data);
    } catch {
      setMessages([]);
    } finally {
      setLoadingMsgs(false);
    }
  };

  const deleteSession = async (sessId, e) => {
    e.stopPropagation();
    await queryAPI.deleteSession(sessId).catch(() => {});
    setSessions((prev) => prev.filter((s) => s.sessionId !== sessId));
    if (selectedSession?.sessionId === sessId) {
      setSelectedSession(null);
      setMessages([]);
    }
  };

  return (
    <div className={s.page}>
      <div className={s.sidebar}>
        <div className={s.sideHeader}>
          <h2>{t('history')}</h2>
          <span className={s.count}>{sessions.length}</span>
        </div>
        {sessions.length === 0 ? (
          <div className={s.empty}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" className={s.emptyIcon}>
              <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
            </svg>
            <p>No sessions yet</p>
          </div>
        ) : (
          <div className={s.sessionList}>
            {sessions.map((sess) => (
              <button
                key={sess.sessionId}
                className={`${s.sessionItem} ${selectedSession?.sessionId === sess.sessionId ? s.selected : ''}`}
                onClick={() => loadSession(sess)}
              >
                <div className={s.sessionInfo}>
                  <p className={s.sessionQuery}>{sess.lastQuery?.slice(0, 48) || 'Untitled'}</p>
                  <p className={s.sessionDate}>{new Date(sess.lastActivity).toLocaleDateString()}</p>
                </div>
                <button className={s.deleteBtn} onClick={(e) => deleteSession(sess.sessionId, e)} title="Delete">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
                  </svg>
                </button>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={s.content}>
        {!selectedSession ? (
          <div className={s.placeholder}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="48" height="48">
              <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/>
            </svg>
            <p>Select a session to view its dashboards</p>
          </div>
        ) : loadingMsgs ? (
          <div className={s.loading}>
            <div className={s.spinner} />
            <p>Loading session...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className={s.placeholder}><p>No messages in this session</p></div>
        ) : (
          <div className={s.msgList}>
            {messages.map((msg, i) => (
              <div key={msg._id || i} className={s.msgWrap}>
                <div className={s.msgQuery}>
                  <span className={s.qLabel}>Q</span>
                  <p>{msg.userMessage}</p>
                  <span className={s.msgDate}>{new Date(msg.createdAt).toLocaleString()}</span>
                </div>
                {msg.charts?.length > 0 && (
                  <Dashboard
                    data={{
                      title: msg.title,
                      summary: msg.summary,
                      sql: msg.sqlGenerated,
                      charts: msg.charts,
                      kpis: msg.kpis,
                      insights: msg.insights,
                      rowCount: msg.rowCount,
                    }}
                    onFollowUp={() => {}}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
