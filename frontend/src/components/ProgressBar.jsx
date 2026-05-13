// frontend/src/components/ProgressBar.jsx
import React from 'react';
import s from './ProgressBar.module.css';

const STEPS = [
  { key: 'schema', label: 'Reading schema' },
  { key: 'history', label: 'Loading context' },
  { key: 'llm', label: 'AI thinking' },
  { key: 'sql', label: 'Querying database' },
  { key: 'kpis', label: 'Computing KPIs' },
  { key: 'translate', label: 'Preparing' },
  { key: 'done', label: 'Done!' },
];

export default function ProgressBar({ step, pct }) {
  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <div className={s.spinWrap}>
          <div className={s.spinner} />
        </div>
        <span className={s.label}>{step || 'Generating dashboard...'}</span>
        <span className={s.pct}>{Math.round(pct || 0)}%</span>
      </div>
      <div className={s.track}>
        <div className={s.fill} style={{ width: `${pct || 0}%` }} />
      </div>
      <div className={s.steps}>
        {STEPS.map((st, i) => {
          const stepIdx = STEPS.findIndex((s) => s.label === step || s.key === step);
          const done = i < stepIdx;
          const active = i === stepIdx;
          return (
            <span key={st.key} className={`${s.step} ${done ? s.done : ''} ${active ? s.active : ''}`}>
              {done ? '✓' : active ? '◉' : '○'} {st.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
