export default function KPICards({ kpis }) {
  if (!kpis?.length) return null;

  const formatValue = (value, format) => {
    if (value === null || value === undefined) return '—';
    const n = Number(value);
    if (isNaN(n)) return value;
    if (format === 'currency') {
      if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
      if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
      if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
      return '$' + n.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    if (format === 'percent') return (n * 100).toFixed(1) + '%';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  };

  const icons = { currency: '💰', number: '📊', percent: '📈', count: '🔢' };

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${Math.min(kpis.length, 4)}, 1fr)`,
      gap: '12px', marginBottom: '4px'
    }}>
      {kpis.map((kpi, i) => (
        <div key={i} style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: '12px', padding: '16px',
          borderTop: `3px solid ${['var(--accent)','var(--accent2)','var(--green)','var(--orange)'][i % 4]}`
        }}>
          <div style={{ fontSize: '20px', marginBottom: '8px' }}>{icons[kpi.format] || '📊'}</div>
          <div style={{
            fontSize: 'clamp(1.2rem, 2vw, 1.6rem)', fontWeight: 800,
            color: ['var(--accent)','var(--accent2)','var(--green)','var(--orange)'][i % 4],
            marginBottom: '4px'
          }}>
            {formatValue(kpi.value, kpi.format)}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text3)', fontWeight: 500 }}>
            {kpi.label}
          </div>
        </div>
      ))}
    </div>
  );
}
