import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/**
 * Chart colour roles.
 * - single: one-series magnitude charts use the brand teal.
 * - seriesA / seriesB: validated categorical pair (CVD-safe) for two-series charts.
 * - priority: status-like colours, always shown next to a text label.
 */
export const CHART_COLORS = {
  single: '#0e7c72',
  seriesA: '#257de0',
  seriesB: '#00b894',
  priority: { P1: '#d92d20', P2: '#e8740c', P3: '#079455' },
  grid: '#eeece6',
  axis: '#667085',
};

const AXIS_PROPS = {
  tick: { fill: CHART_COLORS.axis, fontSize: 12 },
  axisLine: false,
  tickLine: false,
};

function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium text-ink">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 text-ink-soft">
          <span className="size-2 rounded-full" style={{ background: entry.color ?? entry.payload?.fill }} aria-hidden />
          {entry.name}: <span className="font-medium text-ink tabular-nums">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

function LegendText(value) {
  return <span className="text-xs text-ink-soft">{value}</span>;
}

/** Two-series weekly trend (submitted vs resolved). */
export function TrendChart({ data, height = 240 }) {
  const formatWeek = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
        <XAxis dataKey="weekStart" tickFormatter={formatWeek} {...AXIS_PROPS} />
        <YAxis allowDecimals={false} {...AXIS_PROPS} />
        <Tooltip content={<ChartTooltip labelFormatter={(v) => `Week of ${formatWeek(v)}`} />} cursor={{ stroke: CHART_COLORS.grid }} />
        <Legend iconType="circle" iconSize={8} formatter={LegendText} verticalAlign="top" align="right" height={28} />
        <Line type="monotone" dataKey="submitted" name="Submitted" stroke={CHART_COLORS.seriesA} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="resolved" name="Resolved" stroke={CHART_COLORS.seriesB} strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Horizontal single-series bars: [{ label, value }]. */
export function HorizontalBars({ data, height, color = CHART_COLORS.single, name = 'Complaints', labelWidth = 170 }) {
  const chartHeight = height ?? Math.max(120, data.length * 34 + 20);
  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 28, bottom: 0, left: 0 }} barCategoryGap={8}>
        <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
        <XAxis type="number" allowDecimals={false} {...AXIS_PROPS} />
        <YAxis type="category" dataKey="label" width={labelWidth} {...AXIS_PROPS} tick={{ ...AXIS_PROPS.tick, fill: '#3b4456' }} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(16,24,40,0.04)' }} />
        <Bar dataKey="value" name={name} fill={color} radius={[0, 4, 4, 0]} maxBarSize={18} label={{ position: 'right', fontSize: 12, fill: '#3b4456' }}>
          {data.map((entry) => (
            <Cell key={entry.label} fill={entry.color ?? color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Stacked horizontal bars with two series (e.g. resolved vs open per department). */
export function StackedBars({ data, keys, height }) {
  const chartHeight = height ?? Math.max(140, data.length * 36 + 48);
  const colors = [CHART_COLORS.seriesB, CHART_COLORS.seriesA];
  return (
    <ResponsiveContainer width="100%" height={chartHeight}>
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap={8}>
        <CartesianGrid stroke={CHART_COLORS.grid} horizontal={false} />
        <XAxis type="number" allowDecimals={false} {...AXIS_PROPS} />
        <YAxis type="category" dataKey="label" width={170} {...AXIS_PROPS} tick={{ ...AXIS_PROPS.tick, fill: '#3b4456' }} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(16,24,40,0.04)' }} />
        <Legend iconType="circle" iconSize={8} formatter={LegendText} verticalAlign="top" align="right" height={28} />
        {keys.map(({ key, name }, index) => (
          <Bar
            key={key}
            dataKey={key}
            name={name}
            stackId="stack"
            fill={colors[index]}
            stroke="#ffffff"
            strokeWidth={2}
            maxBarSize={18}
            radius={index === keys.length - 1 ? [0, 4, 4, 0] : 0}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
