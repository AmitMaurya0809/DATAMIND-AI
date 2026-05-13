// frontend/src/components/WelcomeScreen.jsx
import React from 'react';
import s from './WelcomeScreen.module.css';

const DEMO_QUERIES = [
  { icon: '📈', text: 'Show monthly revenue trend for 2024', category: 'Trends' },
  { icon: '🏆', text: 'Which are the top 5 products by revenue?', category: 'Rankings' },
  { icon: '🗺️', text: 'Compare sales performance by region', category: 'Comparison' },
  { icon: '🎯', text: 'Analyze Q3 category share and breakdown', category: 'Analysis' },
  { icon: '📊', text: 'Show revenue vs units sold correlation', category: 'Correlation' },
  { icon: '💡', text: 'Give me a full executive sales report', category: 'Report' },
];

export default function WelcomeScreen({ onQuery }) {
  return (
    <div className={s.welcome}>
      {/* Hero */}
      <div className={s.hero}>
        <div className={s.iconWrap}>
          <svg viewBox="0 0 64 64" fill="none" className={s.heroIcon}>
            <circle cx="32" cy="32" r="30" fill="url(#wg)" opacity="0.12"/>
            <path d="M16 44L26 30L32 36L40 24L48 20" stroke="url(#wg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="48" cy="20" r="4" fill="#3b82f6"/>
            <circle cx="26" cy="30" r="3" fill="#06b6d4"/>
            <circle cx="32" cy="36" r="3" fill="#10b981"/>
            <defs>
              <linearGradient id="wg" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
                <stop stopColor="#3b82f6"/>
                <stop offset="1" stopColor="#06b6d4"/>
              </linearGradient>
            </defs>
          </svg>
        </div>
        <h2 className={s.title}>Ask your data anything</h2>
        <p className={s.subtitle}>
          Type or speak a business question in plain English. DataMind AI generates SQL, picks the right chart, and renders an interactive dashboard instantly.
        </p>

        {/* Feature pills */}
        <div className={s.features}>
          {['Natural Language → SQL', 'Smart Chart Selection', 'Voice Input', 'CSV Upload', 'Multi-language', 'Chat History'].map((f) => (
            <span key={f} className={s.feature}>{f}</span>
          ))}
        </div>
      </div>

      {/* Demo queries */}
      <div className={s.queries}>
        <p className={s.queriesLabel}>Try these sample questions:</p>
        <div className={s.queryGrid}>
          {DEMO_QUERIES.map((q) => (
            <button key={q.text} className={s.queryCard} onClick={() => onQuery(q.text)}>
              <span className={s.queryIcon}>{q.icon}</span>
              <span className={s.queryCategory}>{q.category}</span>
              <p className={s.queryText}>{q.text}</p>
              <span className={s.queryArrow}>→</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
