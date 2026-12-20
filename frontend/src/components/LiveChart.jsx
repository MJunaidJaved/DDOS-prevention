
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";

export default function LiveChart({ data }) {
  return (
    <div className="panel chart-panel">
      <div className="panel-heading">
        <div>
          <h3>Traffic Overview</h3>
          <p>Demonstration traffic · Last 60 seconds</p>
        </div>
        <span className="chart-label">SIMULATED</span>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
            <XAxis
              dataKey="time"
              stroke="#94A3B8"
              tick={{ fontSize: 11 }}
            />
            <YAxis stroke="#94A3B8" tick={{ fontSize: 11 }} />

            <Tooltip
              contentStyle={{
                background: "#1E293B",
                border: "1px solid #334155",
                borderRadius: "8px",
                color: "#F8FAFC"
              }}
            />

            <Legend />

            <Line
              type="monotone"
              dataKey="benign"
              name="Benign Traffic"
              stroke="#22C55E"
              strokeWidth={2.5}
              dot={false}
            />

            <Line
              type="monotone"
              dataKey="ddos"
              name="DDoS Traffic"
              stroke="#EF4444"
              strokeWidth={2.5}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
