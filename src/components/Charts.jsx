// Grafik dashboard memakai Recharts. Antarmuka komponen tetap sama dengan versi sebelumnya.
import {
  ResponsiveContainer, BarChart as RBarChart, Bar, AreaChart as RAreaChart, Area,
  XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';

const COLORS = { start: '#2EC5F0', end: '#0A84FF', incident: '#FF8A82', incidentEnd: '#FF3B30' };

function Empty() {
  return <div className="chart-empty">Belum ada data</div>;
}

// Tooltip kaca yang mengikuti tema.
function Tip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  if (row.deploy !== undefined) {
    return (
      <div className="rtip">
        <div className="rtip-title">{label}</div>
        <div className="rtip-row"><i style={{ background: COLORS.end }} />Deploy <strong>{row.deploy}</strong></div>
        <div className="rtip-row"><i style={{ background: COLORS.incidentEnd }} />Insiden <strong>{row.incident}</strong></div>
      </div>
    );
  }
  return (
    <div className="rtip">
      <div className="rtip-title">{row.title ?? label}</div>
      <strong>{payload[0].value}</strong>
    </div>
  );
}

const axisProps = { tickLine: false, axisLine: false, tick: { fontSize: 11 }, interval: 0 };

export function BarChart({ data, height = 150 }) {
  if (!data.some((d) => d.value > 0)) return <Empty />;
  return (
    <div className="rchart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RBarChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 0 }} barCategoryGap="30%">
          <defs>
            <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={COLORS.start} />
              <stop offset="1" stopColor={COLORS.end} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis hide domain={[0, (max) => Math.max(1, max)]} />
          <Tooltip cursor={{ fill: 'rgba(120, 120, 128, 0.08)' }} content={<Tip />} />
          <Bar dataKey="value" fill="url(#gBar)" radius={[8, 8, 4, 4]} maxBarSize={30} animationDuration={600} />
        </RBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StackedBars({ data, height = 150 }) {
  const rows = data.map((d) => ({ ...d, total: d.deploy + d.incident }));
  if (!rows.some((d) => d.total > 0)) return <Empty />;
  return (
    <div className="rchart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RBarChart data={rows} margin={{ top: 6, right: 4, left: 4, bottom: 0 }} barCategoryGap="34%">
          <defs>
            <linearGradient id="gDeploy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={COLORS.start} />
              <stop offset="1" stopColor={COLORS.end} />
            </linearGradient>
            <linearGradient id="gIncident" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={COLORS.incident} />
              <stop offset="1" stopColor={COLORS.incidentEnd} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis hide domain={[0, (max) => Math.max(1, max)]} allowDecimals={false} />
          <Tooltip cursor={{ fill: 'rgba(120, 120, 128, 0.08)' }} content={<Tip />} />
          <Bar dataKey="deploy" stackId="r" fill="url(#gDeploy)" radius={[0, 0, 6, 6]} maxBarSize={30} animationDuration={600} />
          <Bar dataKey="incident" stackId="r" fill="url(#gIncident)" radius={[6, 6, 0, 0]} maxBarSize={30} animationDuration={600} />
        </RBarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LineChart({ data, height = 150 }) {
  if (!data.some((d) => d.value > 0)) return <Empty />;
  return (
    <div className="rchart" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RAreaChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={COLORS.end} stopOpacity={0.32} />
              <stop offset="1" stopColor={COLORS.end} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 4" />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis hide domain={[0, (max) => Math.max(1, max)]} allowDecimals={false} />
          <Tooltip cursor={{ stroke: COLORS.end, strokeOpacity: 0.3 }} content={<Tip />} />
          <Area
            type="monotone"
            dataKey="value"
            stroke={COLORS.end}
            strokeWidth={2.5}
            fill="url(#gArea)"
            dot={{ r: 3, strokeWidth: 2, stroke: COLORS.end, fill: 'var(--glass-strong)' }}
            activeDot={{ r: 5 }}
            animationDuration={700}
          />
        </RAreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="hbars">
      {data.map((d) => (
        <div className="hbar-row" key={d.label}>
          <span className="hbar-label">{d.label}</span>
          <div className="hbar-track"><div style={{ width: `${(d.value / max) * 100}%` }} /></div>
          <strong className="hbar-value">{d.value}</strong>
        </div>
      ))}
    </div>
  );
}
