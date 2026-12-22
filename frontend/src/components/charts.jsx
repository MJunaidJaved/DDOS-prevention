import {
  BarChart,
  Bar,
  Cell,
  LabelList,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

export const COLOR = {
  benign: "var(--benign)",
  ddos: "var(--attack)",
  ink: "var(--ink)"
};

const AXIS_TICK = { fill: "var(--ink-3)", fontSize: 12 };

function ChartTip({ active, payload, label, unit = "", formatLabel, format }) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="chart-tip">
      <div className="tip-title">
        {formatLabel ? formatLabel(label, payload) : label}
      </div>

      {payload.map((item) => (
        <div className="tip-row" key={item.dataKey}>
          <span style={{ "--swatch": item.color || item.fill }}>
            {item.name}
          </span>
          <strong>
            {format ? format(item.value) : Number(item.value).toLocaleString()}
            {unit}
          </strong>
        </div>
      ))}
    </div>
  );
}

export const VERDICT_SERIES = [
  { key: "benign", label: "Benign", color: COLOR.benign },
  { key: "ddos", label: "DDoS", color: COLOR.ddos }
];

export const VERDICT_LEGEND = VERDICT_SERIES.map((s) => ({
  label: s.label,
  color: s.color
}));

// Vertical stacked bars, one stack per category, benign under DDoS.
export function VerdictBars({ data, xKey, interval = "preserveEnd", minTickGap = 24 }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -8 }}>
        <CartesianGrid vertical={false} stroke="var(--rule)" />

        <XAxis
          dataKey={xKey}
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={{ stroke: "var(--rule-strong)" }}
          interval={interval}
          minTickGap={minTickGap}
        />

        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={44}
        />

        <Tooltip
          cursor={{ fill: "var(--wash)" }}
          content={<ChartTip />}
          isAnimationActive={false}
        />

        {VERDICT_SERIES.map((series) => (
          <Bar
            key={series.key}
            dataKey={series.key}
            name={series.label}
            stackId="verdict"
            fill={series.color}
            stroke="var(--paper)"
            strokeWidth={1}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

// Horizontal bars of one measure, labelled at the end of each bar.
export function RankedBars({ data, labelKey, valueKey, format, name, color = COLOR.ink, labelWidth = 150 }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 0, right: 52, bottom: 0, left: 0 }}
        barCategoryGap={6}
      >
        <XAxis type="number" hide domain={[0, "dataMax"]} />

        <YAxis
          type="category"
          dataKey={labelKey}
          tick={{ ...AXIS_TICK, fill: "var(--ink-2)" }}
          tickLine={false}
          axisLine={{ stroke: "var(--rule-strong)" }}
          width={labelWidth}
          interval={0}
        />

        <Tooltip
          cursor={{ fill: "var(--wash)" }}
          content={<ChartTip format={format} />}
          isAnimationActive={false}
        />

        <Bar
          dataKey={valueKey}
          name={name}
          fill={color}
          radius={[0, 3, 3, 0]}
          isAnimationActive={false}
        >
          <LabelList
            dataKey={valueKey}
            position="right"
            formatter={format}
            style={{ fill: "var(--ink)", fontSize: 12, fontFamily: "var(--font-mono)" }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

// Horizontal bars that go left (toward benign) or right (toward DDoS).
export function EffectBars({ data }) {
  const limit = Math.max(0.05, ...data.map((d) => Math.abs(d.effect)));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        layout="vertical"
        stackOffset="sign"
        margin={{ top: 0, right: 56, bottom: 0, left: 8 }}
        barCategoryGap={5}
      >
        <XAxis type="number" hide domain={[-limit, limit]} />

        <YAxis
          type="category"
          dataKey="feature"
          tick={{ ...AXIS_TICK, fill: "var(--ink-2)" }}
          tickLine={false}
          axisLine={false}
          width={130}
          interval={0}
        />

        <Tooltip
          cursor={{ fill: "var(--wash)" }}
          content={<EffectTip />}
          isAnimationActive={false}
        />

        <Bar dataKey="effect" isAnimationActive={false}>
          {data.map((item) => (
            <Cell
              key={item.feature}
              fill={item.effect >= 0 ? COLOR.ddos : COLOR.benign}
            />
          ))}

          <LabelList
            dataKey="effect"
            position="right"
            formatter={(v) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`}
            style={{ fill: "var(--ink)", fontSize: 12, fontFamily: "var(--font-mono)" }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function EffectTip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const item = payload[0].payload;

  return (
    <div className="chart-tip">
      <div className="tip-title">{item.feature}</div>
      <div className="tip-row"><span style={{ "--swatch": "transparent" }}>Entered</span><strong>{item.value}</strong></div>
      <div className="tip-row"><span style={{ "--swatch": "transparent" }}>Benign sample</span><strong>{item.baseline}</strong></div>
      <div className="tip-row">
        <span style={{ "--swatch": item.effect >= 0 ? COLOR.ddos : COLOR.benign }}>
          {item.effect >= 0 ? "Pushes toward DDoS" : "Pushes toward benign"}
        </span>
        <strong>{(Math.abs(item.effect) * 100).toFixed(1)} pts</strong>
      </div>
    </div>
  );
}
