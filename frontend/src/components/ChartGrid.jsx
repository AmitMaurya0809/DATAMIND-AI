// frontend/src/components/ChartGrid.jsx — updated to use ChartWidget
// ChartWidget handles fullscreen, download, hover, type badge.
import ChartWidget from './ChartWidget';
// Legacy imports kept for compatibility
import { useState } from 'react';
import {
  LineChart, BarChart, PieChart, AreaChart, ScatterChart, ComposedChart,
  Line, Bar, Pie, Area, Scatter, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const PALETTES = {
  blue:   ['#3b82f6','#60a5fa','#93c5fd','#1d4ed8','#2563eb'],
  purple: ['#8b5cf6','#a78bfa','#c4b5fd','#6d28d9','#7c3aed'],
  green:  ['#10b981','#34d399','#6ee7b7','#047857','#059669'],
  mixed:  ['#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444'],
  warm:   ['#f59e0b','#fb923c','#ef4444','#e11d48','#be185d'],
};

const DEFAULT_COLORS = PALETTES.mixed;

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg3)', border: '1px solid var(--border)',
      borderRadius: '10px', padding: '10px 14px', fontSize: '13px',
      boxShadow: 'var(--shadow)'
    }}>
      {label && <p style={{ color: 'var(--text2)', marginBottom: '6px', fontWeight: 600 }}>{label}</p>}
      {payload.map((entry, i) => (
        <div key={i} style={{ color: entry.color, display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: entry.color, flexShrink: 0, display: 'inline-block' }} />
          <span style={{ color: 'var(--text2)' }}>{entry.name}:</span>
          <span style={{ fontWeight: 600 }}>
            {typeof entry.value === 'number' ? entry.value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

function SingleChart({ config, data }) {
  const { type, xKey, yKeys = [] } = config;
  const colors = PALETTES[config.colorScheme] || DEFAULT_COLORS;

  if (!data?.length || !xKey || !yKeys.length) {
    return <div style={{ height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)' }}>No data</div>;
  }

  const commonProps = {
    data, margin: { top: 5, right: 20, left: 10, bottom: 30 }
  };

  const axisStyle = { fill: 'var(--text3)', fontSize: 11 };

  if (type === 'pie' || type === 'donut') {
    const innerR = type === 'donut' ? 50 : 0;
    return (
      <ResponsiveContainer width="100%" height={240}>
        <PieChart>
          <Pie data={data} dataKey={yKeys[0]} nameKey={xKey}
            innerRadius={innerR} outerRadius={90} paddingAngle={2}
            label={({ name, percent }) => percent > 0.05 ? `${name} (${(percent * 100).toFixed(0)}%)` : ''}>
            {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} stroke="none" />)}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text2)' }} />
        </PieChart>
      </ResponsiveContainer>
    );
  }

  if (type === 'scatter') {
    return (
      <ResponsiveContainer width="100%" height={240}>
        <ScatterChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey={xKey} tick={axisStyle} />
          <YAxis tick={axisStyle} />
          <Tooltip content={<CustomTooltip />} />
          <Scatter data={data} fill={colors[0]} />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  if (type === 'area') {
    return (
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart {...commonProps}>
          <defs>
            {yKeys.map((k, i) => (
              <linearGradient key={k} id={`grad-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={colors[i % colors.length]} stopOpacity={0.25} />
                <stop offset="95%" stopColor={colors[i % colors.length]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey={xKey} tick={axisStyle} angle={-30} textAnchor="end" />
          <YAxis tick={axisStyle} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text2)' }} />
          {yKeys.map((k, i) => (
            <Area key={k} type="monotone" dataKey={k} stroke={colors[i % colors.length]}
              fill={`url(#grad-${i})`} strokeWidth={2} dot={{ r: 3, fill: colors[i % colors.length] }} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  if (type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={240}>
        <LineChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey={xKey} tick={axisStyle} angle={-30} textAnchor="end" />
          <YAxis tick={axisStyle} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text2)' }} />
          {yKeys.map((k, i) => (
            <Line key={k} type="monotone" dataKey={k} stroke={colors[i % colors.length]}
              strokeWidth={2.5} dot={{ r: 4, fill: colors[i % colors.length] }}
              activeDot={{ r: 6 }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  // Default: bar
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart {...commonProps}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey={xKey} tick={axisStyle} angle={-30} textAnchor="end" />
        <YAxis tick={axisStyle} />
        <Tooltip content={<CustomTooltip />} />
        <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text2)' }} />
        {yKeys.map((k, i) => (
          <Bar key={k} dataKey={k} fill={colors[i % colors.length]}
            radius={[5, 5, 0, 0]} maxBarSize={60} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function ChartGrid({ charts, data }) {
  const [expanded, setExpanded] = useState(null);

  const gridCols = charts.length === 1 ? '1fr' : charts.length === 2 ? '1fr 1fr' : 'repeat(auto-fill, minmax(400px, 1fr))';

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: gridCols, gap: '16px' }}>
        {charts.map((cfg, i) => (
          <div key={i} style={{
            background: 'var(--surface)', border: '1px solid var(--border)',
            borderRadius: '14px', overflow: 'hidden', transition: 'border-color 0.2s'
          }}
            onMouseOver={e => e.currentTarget.style.borderColor = 'var(--border2)'}
            onMouseOut={e => e.currentTarget.style.borderColor = 'var(--border)'}
          >
            <div style={{
              padding: '14px 16px 4px', display: 'flex',
              justifyContent: 'space-between', alignItems: 'flex-start'
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '2px' }}>{cfg.title}</div>
                {cfg.description && <div style={{ fontSize: '11px', color: 'var(--text3)' }}>{cfg.description}</div>}
              </div>
              <span style={{
                background: 'var(--surface2)', color: 'var(--text3)',
                padding: '3px 8px', borderRadius: '6px', fontSize: '11px',
                textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600
              }}>{cfg.type}</span>
            </div>
            <div style={{ padding: '8px 8px 12px' }}>
              <SingleChart config={cfg} data={data} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
