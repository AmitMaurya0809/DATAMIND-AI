import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import QueryBar from './components/QueryBar';
import ThemeSwitcher from './components/ThemeSwitcher';
import useStore from './store/useStore';
import useSocket from './hooks/useSocket';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL || '';

export default function App() {
  const { t, i18n } = useTranslation();
  const {
    isLoading, setLoading, setProgress, setError, setResult, addChatMessage,
    sessionId, csvSessionId, dataSource, language, sidebarOpen, chatMessages,
    clearChat, setLanguage, setSidebarOpen, csvFilename,
  } = useStore();

  const [queryInput, setQueryInput] = useState('');
  useSocket();

  useEffect(() => { i18n.changeLanguage(language); }, [language]);

  const handleQuery = async (query, inputType = 'text') => {
    if (!query.trim() || isLoading) return;
    setError(null);
    setLoading(true);
    setProgress({ step: 'start', pct: 5, message: 'Starting analysis...' });
    addChatMessage({ role: 'user', content: query, inputType });

    try {
      // ── CRITICAL FIX: use csvSessionId when querying uploaded CSV data ──
      const effectiveSessionId = (dataSource === 'csv' && csvSessionId) ? csvSessionId : sessionId;

      const { data } = await axios.post(`${API}/api/query`, {
        query,
        sessionId: effectiveSessionId,   // ← backend uses this to find the right DB
        language,
        dataSource,
        inputType,
        userId: 'user-' + sessionId.substring(0, 8),
      });

      if (!data.canAnswer) {
        addChatMessage({ role: 'error', content: data.error || 'Cannot answer this query.' });
        setError(data.error);
      } else {
        setResult(data);
        addChatMessage({
          role: 'assistant', content: data.summary,
          charts: data.charts, kpis: data.kpis,
          insights: data.insights, data: data.data,
          sql: data.sql, followUps: data.suggestedFollowUps,
          rowCount: data.rowCount,
        });
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Connection failed. Is the backend running on :4000?';
      setError(msg);
      addChatMessage({ role: 'error', content: msg });
    } finally {
      setLoading(false);
      setProgress({ step: 'done', pct: 100, message: '' });
    }
  };

  const handleFollowUp = (q) => { setQueryInput(q); handleQuery(q); };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg)' }}>
      <Sidebar />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* ── Header ── */}
        <header style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 1.25rem', height: '58px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg2)', flexShrink: 0, gap: '12px',
        }}>
          {/* Left */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{ background: 'none', border: 'none', color: 'var(--text2)', fontSize: '18px', padding: '6px', borderRadius: '6px', cursor: 'pointer', flexShrink: 0 }}
            >☰</button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
              <div style={{
                width: 28, height: 28, borderRadius: '8px', flexShrink: 0,
                background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '14px', fontWeight: 800, color: '#fff',
              }}>D</div>
              <span style={{ fontWeight: 700, fontSize: '15px', whiteSpace: 'nowrap' }}>DataMind AI</span>
            </div>

            {csvFilename && (
              <span style={{
                background: 'rgba(16,185,129,0.12)', color: 'var(--green)',
                border: '1px solid rgba(16,185,129,0.25)',
                padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500,
                maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>📎 {csvFilename}</span>
            )}

            {dataSource === 'demo' && (
              <span style={{
                background: 'rgba(59,130,246,0.12)', color: 'var(--accent)',
                border: '1px solid rgba(59,130,246,0.25)',
                padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 500,
              }}>🎯 Demo Data</span>
            )}
          </div>

          {/* Right */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <select
              value={language}
              onChange={e => setLanguage(e.target.value)}
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                color: 'var(--text2)', padding: '5px 9px', borderRadius: '8px',
                fontSize: '12.5px', cursor: 'pointer',
              }}
            >
              <option value="en">🇺🇸 EN</option>
              <option value="hi">🇮🇳 HI</option>
              <option value="fr">🇫🇷 FR</option>
              <option value="es">🇪🇸 ES</option>
              <option value="de">🇩🇪 DE</option>
            </select>

            <ThemeSwitcher />

            <button
              onClick={clearChat}
              style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                color: 'var(--text2)', padding: '5px 12px', borderRadius: '8px',
                fontSize: '13px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
              }}
              onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--text)'; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text2)'; }}
            >+ New Chat</button>
          </div>
        </header>

        {/* ── Main ── */}
        <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
          {chatMessages.length === 0
            ? <WelcomeScreen onQuery={handleQuery} dataSource={dataSource} csvFilename={csvFilename} />
            : <Dashboard messages={chatMessages} onFollowUp={handleFollowUp} />
          }
        </div>

        {/* ── Query Bar ── */}
        <QueryBar
          value={queryInput}
          onChange={setQueryInput}
          onSubmit={(q) => { setQueryInput(''); handleQuery(q); }}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}

// ── Welcome Screen ──────────────────────────────────────────────────────────
function WelcomeScreen({ onQuery, dataSource, csvFilename }) {
  const csvDemos = [
    { icon: '🚗', text: 'Show average price by BMW model', tag: 'Price Analysis' },
    { icon: '⛽', text: 'Compare fuel types by average MPG', tag: 'Fuel Efficiency' },
    { icon: '📊', text: 'Show vehicle count by transmission type', tag: 'Inventory' },
    { icon: '💰', text: 'Which year has the highest average price?', tag: 'Year Trend' },
    { icon: '🔢', text: 'Show mileage distribution by engine size', tag: 'Engine Analysis' },
    { icon: '🏆', text: 'Top 5 most fuel efficient models', tag: 'Rankings' },
  ];

  const demoDemos = [
    { icon: '📊', text: 'Show monthly sales revenue for Q3 broken down by region', tag: 'Sales Analysis' },
    { icon: '🏆', text: 'Compare top 5 products by revenue and units sold', tag: 'Product Ranking' },
    { icon: '📈', text: 'Show revenue trend over all months with category breakdown', tag: 'Trend Analysis' },
    { icon: '👥', text: 'Analyze employee performance scores by department', tag: 'HR Analytics' },
    { icon: '💰', text: 'What is the profit margin by category across all regions?', tag: 'Profitability' },
    { icon: '🔍', text: 'Show me the top performing products and their stock levels', tag: 'Inventory' },
  ];

  const demos = dataSource === 'csv' ? csvDemos : demoDemos;

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '2rem', gap: '2rem',
    }}>
      <div style={{ textAlign: 'center', maxWidth: 580 }}>
        <div style={{
          width: 68, height: 68, borderRadius: '18px',
          background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '30px', margin: '0 auto 1.2rem',
          boxShadow: '0 8px 32px rgba(59,130,246,0.3)',
        }}>🧠</div>

        {dataSource === 'csv' && csvFilename ? (
          <>
           <h1 style={{
  fontSize: 'clamp(1.4rem, 3vw, 2.1rem)',
  fontWeight: 800,
  backgroundImage: 'linear-gradient(135deg, var(--text), var(--green))',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
  marginBottom: '0.5rem',
}}>
  📎 {csvFilename} Ready!
</h1>
            <p style={{ color: 'var(--text2)', fontSize: '0.95rem', lineHeight: 1.6 }}>
              Your CSV is loaded and ready to analyze. Ask any question about your data below.
            </p>
          </>
        ) : (
          <>
           <h1 style={{
  fontSize: 'clamp(1.6rem, 3.5vw, 2.5rem)',
  fontWeight: 800,
  backgroundImage: 'linear-gradient(135deg, var(--text), var(--accent-h))',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
  marginBottom: '0.6rem',
}}>
  Ask Your Data Anything
</h1>
            <p style={{ color: 'var(--text2)', fontSize: '1rem', lineHeight: 1.6 }}>
              Type any business question in plain English — get charts, KPIs and AI insights instantly.
            </p>
          </>
        )}
      </div>

      <div style={{ width: '100%', maxWidth: 720 }}>
        <p style={{ color: 'var(--text3)', fontSize: '11px', textAlign: 'center', marginBottom: '0.85rem', textTransform: 'uppercase', letterSpacing: '1.2px', fontWeight: 600 }}>
          {dataSource === 'csv' ? 'Try these queries on your data' : 'Try these example queries'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '10px' }}>
          {demos.map((d, i) => (
            <button key={i} onClick={() => onQuery(d.text)} style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: '12px', padding: '12px 14px', cursor: 'pointer',
              textAlign: 'left', transition: 'all 0.18s',
              display: 'flex', gap: '10px', alignItems: 'flex-start',
            }}
              onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--surface2)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--surface)'; e.currentTarget.style.transform = 'none'; }}
            >
              <span style={{ fontSize: '20px', flexShrink: 0, marginTop: '1px' }}>{d.icon}</span>
              <div>
                <div style={{ fontSize: '9.5px', color: 'var(--accent)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '3px' }}>{d.tag}</div>
                <div style={{ fontSize: '13px', color: 'var(--text)', lineHeight: 1.5 }}>{d.text}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
