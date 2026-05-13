// frontend/src/components/ChartWidget.jsx
// A self-contained chart card with title, type badge, fullscreen modal, PNG download, and zoom controls.
// Used by ChartGrid.jsx — wraps every individual chart.

import { useState, useRef, useCallback } from 'react';
import {
  LineChart, BarChart, PieChart, AreaChart, ScatterChart,
  Line, Bar, Pie, Area, Scatter, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';

// ─── Colour palettes ────────────────────────────────────────────────────────
const PALETTES = {
  blue:   ['#3b82f6', '#60a5fa', '#93c5fd', '#1d4ed8', '#2563eb'],
  purple: ['#8b5cf6', '#a78bfa', '#c4b5fd', '#6d28d9', '#7c3aed'],
  green:  ['#10b981', '#34d399', '#6ee7b7', '#047857', '#059669'],
  mixed:  ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'],
  warm:   ['#f59e0b', '#fb923c', '#ef4444', '#e11d48', '#be185d'],
  cool:   ['#06b6d4', '#0ea5e9', '#3b82f6', '#8b5cf6', '#a855f7'],
};
const DEFAULT_PALETTE = PALETTES.mixed;

// ─── Custom Tooltip ──────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: '#0d1117',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '10px',
      padding: '10px 14px',
      fontSize: '12.5px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
      minWidth: '140px',
    }}>
      {label && (
        <p style={{
          color: '#94a3b8', marginBottom: '8px', fontWeight: 600,
          paddingBottom: '6px', borderBottom: '1px solid rgba(255,255,255,0.08)',
          fontSize: '12px',
        }}>
          {label}
        </p>
      )}
      {payload.map((entry, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '2px 0' }}>
          <span style={{
            width: 8, height: 8, borderRadius: '50%',
            background: entry.color, flexShrink: 0, display: 'inline-block',
          }} />
          <span style={{ color: '#94a3b8', flex: 1 }}>{entry.name}</span>
          <span style={{ color: '#f0f4ff', fontWeight: 700, fontFamily: 'monospace' }}>
            {typeof entry.value === 'number'
              ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
              : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Axis tick style ─────────────────────────────────────────────────────────
const TICK = { fill: '#64748b', fontSize: 11, fontFamily: 'DM Mono, monospace' };

// ─── Individual chart renderer ────────────────────────────────────────────────
function ChartRenderer({ config, data, height = 240 }) {
  const { type = 'bar', xKey, yKeys = [], colorScheme } = config;
  const colors = PALETTES[colorScheme] || DEFAULT_PALETTE;

  if (!data?.length || !xKey || !yKeys.length) {
    return (
      <div style={{
        height, display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        color: '#475569', gap: '8px',
      }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" width="32" height="32" style={{ opacity: 0.4 }}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 17V9M12 17v-6M15 17v-3" />
        </svg>
        <span style={{ fontSize: '12px' }}>No data available</span>
      </div>
    );
  }

  const margin = { top: 8, right: 16, left: 8, bottom: 32 };

  // PIE / DONUT
  if (type === 'pie' || type === 'donut') {
    const innerRadius = type === 'donut' ? '55%' : 0;
    return (
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            dataKey={yKeys[0]}
            nameKey={xKey}
            innerRadius={innerRadius}
            outerRadius="75%"
            paddingAngle={type === 'donut' ? 3 : 1}
            label={({ name, percent }) =>
              percent > 0.04 ? `${String(name).slice(0, 10)} ${(percent * 100).toFixed(0)}%` : ''
            }
            labelLine={false}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={colors[i % colors.length]} stroke="none" />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 11, color: '#94a3b8', paddingTop: 8 }}
            iconType="circle"
            iconSize={8}
          />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  // SCATTER
  if (type === 'scatter') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <ScatterChart margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey={xKey} tick={TICK} />
          <YAxis tick={TICK} width={45} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Scatter data={data} fill={colors[0]} opacity={0.85} />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  // AREA
  if (type === 'area') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={margin}>
          <defs>
            {yKeys.map((k, i) => (
              <linearGradient key={k} id={`ag-${i}-${config.title?.slice(0,5)}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={colors[i % colors.length]} stopOpacity={0.3} />
                <stop offset="95%" stopColor={colors[i % colors.length]} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey={xKey} tick={TICK} angle={-25} textAnchor="end" height={48} />
          <YAxis tick={TICK} width={50} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} iconType="circle" iconSize={8} />
          {yKeys.map((k, i) => (
            <Area
              key={k}
              type="monotone"
              dataKey={k}
              stroke={colors[i % colors.length]}
              fill={`url(#ag-${i}-${config.title?.slice(0,5)})`}
              strokeWidth={2.5}
              dot={{ r: 3, fill: colors[i % colors.length], strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  // LINE
  if (type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={margin}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey={xKey} tick={TICK} angle={-25} textAnchor="end" height={48} />
          <YAxis tick={TICK} width={50} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} iconType="circle" iconSize={8} />
          {yKeys.map((k, i) => (
            <Line
              key={k}
              type="monotone"
              dataKey={k}
              stroke={colors[i % colors.length]}
              strokeWidth={2.5}
              dot={{ r: 4, fill: colors[i % colors.length], strokeWidth: 0 }}
              activeDot={{ r: 6, strokeWidth: 2, stroke: '#fff' }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  // HORIZONTAL BAR
  if (type === 'bar-horizontal' || type === 'hbar') {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 80, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
          <XAxis type="number" tick={TICK} />
          <YAxis type="category" dataKey={xKey} tick={TICK} width={76} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
          {yKeys.map((k, i) => (
            <Bar key={k} dataKey={k} fill={colors[i % colors.length]} radius={[0, 5, 5, 0]} maxBarSize={32} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    );
  }

  // DEFAULT: BAR (vertical)
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={margin}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
        <XAxis dataKey={xKey} tick={TICK} angle={-25} textAnchor="end" height={48} />
        <YAxis tick={TICK} width={50} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} iconType="circle" iconSize={8} />
        {yKeys.map((k, i) => (
          <Bar
            key={k}
            dataKey={k}
            fill={colors[i % colors.length]}
            radius={[5, 5, 0, 0]}
            maxBarSize={56}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

// ─── Type label colours ──────────────────────────────────────────────────────
const TYPE_COLORS = {
  bar: '#3b82f6', line: '#8b5cf6', area: '#06b6d4',
  pie: '#f59e0b', donut: '#f59e0b', scatter: '#10b981',
  'bar-horizontal': '#3b82f6', hbar: '#3b82f6',
};

// ─── Main ChartWidget ────────────────────────────────────────────────────────
export default function ChartWidget({ config, data, fullWidth = false }) {
  const [fullscreen, setFullscreen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const chartRef = useRef(null);

  const typeColor = TYPE_COLORS[config?.type] || '#94a3b8';

  // Download chart as PNG via html2canvas (gracefully fails if not available)
  const handleDownload = useCallback(() => {
    const node = chartRef.current;
    if (!node) return;
    if (window.html2canvas) {
      window.html2canvas(node, { backgroundColor: '#0b1020', scale: 2 }).then(canvas => {
        const link = document.createElement('a');
        link.download = `${config.title || 'chart'}.png`;
        link.href = canvas.toDataURL();
        link.click();
      });
    } else {
      // Fallback: notify user
      alert('Download requires html2canvas. Add <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script> to index.html');
    }
  }, [config.title]);

  if (!config) return null;

  return (
    <>
      {/* ─── CARD ─── */}
      <div
        ref={chartRef}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          background: 'var(--surface, #141d2e)',
          border: `1px solid ${hovered ? 'rgba(59,130,246,0.35)' : 'var(--border, #243047)'}`,
          borderRadius: '14px',
          overflow: 'hidden',
          transition: 'border-color 0.2s, box-shadow 0.2s',
          boxShadow: hovered ? '0 4px 24px rgba(59,130,246,0.08)' : 'none',
          gridColumn: fullWidth ? 'span 2' : undefined,
        }}
      >
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'flex-start',
          justifyContent: 'space-between',
          padding: '14px 16px 6px',
          gap: '10px',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {/* Type badge */}
            <span style={{
              fontSize: '9.5px', fontWeight: 700,
              textTransform: 'uppercase', letterSpacing: '1px',
              color: typeColor,
              background: `${typeColor}18`,
              border: `1px solid ${typeColor}30`,
              padding: '2px 7px', borderRadius: '5px',
              fontFamily: 'DM Mono, monospace',
              display: 'inline-block', marginBottom: '5px',
            }}>
              {config.type || 'chart'}
            </span>
            {/* Title */}
            <div style={{
              fontSize: '13.5px', fontWeight: 600,
              color: 'var(--text-0, #f0f4ff)',
              lineHeight: 1.3, marginBottom: '2px',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {config.title || 'Chart'}
            </div>
            {/* Description */}
            {config.description && (
              <div style={{ fontSize: '11px', color: 'var(--text-3, #475569)', lineHeight: 1.4 }}>
                {config.description}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
            {/* Download */}
            <button
              onClick={handleDownload}
              title="Download as PNG"
              style={{
                background: 'none', border: 'none', color: '#475569',
                padding: '5px', borderRadius: '6px', cursor: 'pointer',
                transition: 'color 0.15s, background 0.15s',
                display: 'flex', alignItems: 'center',
              }}
              onMouseOver={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              onMouseOut={e => { e.currentTarget.style.color = '#475569'; e.currentTarget.style.background = 'none'; }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
            </button>
            {/* Fullscreen */}
            <button
              onClick={() => setFullscreen(true)}
              title="Expand chart"
              style={{
                background: 'none', border: 'none', color: '#475569',
                padding: '5px', borderRadius: '6px', cursor: 'pointer',
                transition: 'color 0.15s, background 0.15s',
                display: 'flex', alignItems: 'center',
              }}
              onMouseOver={e => { e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
              onMouseOut={e => { e.currentTarget.style.color = '#475569'; e.currentTarget.style.background = 'none'; }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                <polyline points="15 3 21 3 21 9" />
                <polyline points="9 21 3 21 3 15" />
                <line x1="21" y1="3" x2="14" y2="10" />
                <line x1="3" y1="21" x2="10" y2="14" />
              </svg>
            </button>
          </div>
        </div>

        {/* Chart body */}
        <div style={{ padding: '4px 10px 14px' }}>
          <ChartRenderer config={config} data={data} height={230} />
        </div>

        {/* Footer: row count */}
        {data?.length > 0 && (
          <div style={{
            padding: '6px 16px 10px',
            fontSize: '10.5px', color: '#475569',
            display: 'flex', alignItems: 'center', gap: '5px',
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="11" height="11">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18M3 15h18M9 3v18" />
            </svg>
            {data.length.toLocaleString()} rows · {(config.yKeys || []).length} metric{(config.yKeys || []).length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {/* ─── FULLSCREEN MODAL ─── */}
      {fullscreen && (
        <div
          onClick={() => setFullscreen(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(8px)',
            zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '24px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#0c1322',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '18px',
              width: '100%', maxWidth: '960px',
              maxHeight: '90vh',
              overflow: 'hidden',
              boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
              animation: 'bounceIn 0.25s ease',
              display: 'flex', flexDirection: 'column',
            }}
          >
            {/* Modal header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.03)',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{
                  fontSize: '10px', fontWeight: 700, textTransform: 'uppercase',
                  letterSpacing: '1px', color: typeColor,
                  background: `${typeColor}18`, border: `1px solid ${typeColor}30`,
                  padding: '2px 8px', borderRadius: '5px',
                  fontFamily: 'DM Mono, monospace',
                }}>
                  {config.type || 'chart'}
                </span>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#f0f4ff' }}>
                  {config.title}
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  onClick={handleDownload}
                  style={{
                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                    color: '#94a3b8', padding: '6px 14px', borderRadius: '8px',
                    fontSize: '12.5px', cursor: 'pointer', fontFamily: 'inherit',
                    display: 'flex', alignItems: 'center', gap: '6px', transition: 'all 0.15s',
                  }}
                  onMouseOver={e => e.currentTarget.style.color = '#f0f4ff'}
                  onMouseOut={e => e.currentTarget.style.color = '#94a3b8'}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download PNG
                </button>
                <button
                  onClick={() => setFullscreen(false)}
                  style={{
                    background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)',
                    color: '#94a3b8', width: '32px', height: '32px', borderRadius: '8px',
                    fontSize: '16px', cursor: 'pointer', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
                  }}
                  onMouseOver={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; e.currentTarget.style.color = '#f87171'; }}
                  onMouseOut={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#94a3b8'; }}
                  title="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal chart body */}
            <div style={{ padding: '20px 20px 24px', flex: 1, overflow: 'auto' }}>
              {config.description && (
                <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px', lineHeight: 1.5 }}>
                  {config.description}
                </p>
              )}
              <ChartRenderer config={config} data={data} height={420} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Also export ChartRenderer for direct use
export { ChartRenderer };
