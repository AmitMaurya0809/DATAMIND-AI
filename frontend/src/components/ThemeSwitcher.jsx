// frontend/src/components/ThemeSwitcher.jsx
// Theme switcher — 5 themes with live preview dots

import { useState } from 'react';
import useStore from '../store/useStore';

const THEMES = [
  { id: 'dark',   label: '🌙 Dark',    accent: '#3b82f6', bg: '#060b14' },
  { id: 'light',  label: '☀️ Light',   accent: '#2563eb', bg: '#f0f4ff' },
  { id: 'blue',   label: '🌊 Ocean',   accent: '#00b4ff', bg: '#030d1a' },
  { id: 'purple', label: '🔮 Galaxy',  accent: '#a855f7', bg: '#08031a' },
  { id: 'forest', label: '🌿 Forest',  accent: '#10b981', bg: '#020e08' },
];

export default function ThemeSwitcher() {
  const { theme, setTheme } = useStore();
  const [open, setOpen]     = useState(false);
  const current = THEMES.find(t => t.id === theme) || THEMES[0];

  return (
    <div style={{ position: 'relative' }}>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(o => !o)}
        title="Change theme"
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '5px 12px',
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: '8px', color: 'var(--text2)',
          fontSize: '13px', fontWeight: 500,
          cursor: 'pointer', transition: 'all 0.15s',
          whiteSpace: 'nowrap',
        }}
        onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--text)'; }}
        onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text2)'; }}
      >
        {/* Color dot */}
        <span style={{
          width: 10, height: 10, borderRadius: '50%',
          background: current.accent, flexShrink: 0,
          boxShadow: `0 0 6px ${current.accent}80`,
        }} />
        {current.label}
        <span style={{ fontSize: '10px', opacity: 0.6 }}>{open ? '▲' : '▼'}</span>
      </button>

      {/* Dropdown */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            onClick={() => setOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 999 }}
          />
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: '12px', padding: '8px',
            boxShadow: 'var(--shadow)', zIndex: 1000,
            minWidth: '170px',
            animation: 'fadeIn 0.15s ease both',
          }}>
            <div style={{ fontSize: '10px', color: 'var(--text3)', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', padding: '4px 8px 8px' }}>
              Appearance
            </div>
            {THEMES.map(t => (
              <button
                key={t.id}
                onClick={() => { setTheme(t.id); setOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  width: '100%', padding: '8px 10px',
                  background: theme === t.id ? 'rgba(255,255,255,0.06)' : 'none',
                  border: `1px solid ${theme === t.id ? 'var(--accent)' : 'transparent'}`,
                  borderRadius: '8px',
                  color: theme === t.id ? 'var(--text)' : 'var(--text2)',
                  fontSize: '13.5px', fontWeight: theme === t.id ? 600 : 400,
                  cursor: 'pointer', transition: 'all 0.12s',
                  textAlign: 'left',
                }}
                onMouseOver={e => { if (theme !== t.id) { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = 'var(--text)'; } }}
                onMouseOut={e => { if (theme !== t.id) { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'var(--text2)'; } }}
              >
                {/* Theme preview chip */}
                <span style={{
                  display: 'flex', gap: '3px', flexShrink: 0,
                }}>
                  <span style={{ width: 8, height: 16, borderRadius: '3px 0 0 3px', background: t.bg, border: '1px solid rgba(255,255,255,0.1)' }} />
                  <span style={{ width: 8, height: 16, borderRadius: '0 3px 3px 0', background: t.accent }} />
                </span>
                {t.label}
                {theme === t.id && <span style={{ marginLeft: 'auto', color: 'var(--accent)', fontSize: '12px' }}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
