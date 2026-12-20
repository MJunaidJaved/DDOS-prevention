
import { useEffect, useState } from "react";

import {
  Activity,
  ShieldCheck,
  ShieldAlert,
  Gauge,
  RefreshCw
} from "lucide-react";

import StatCard from "../components/StatCard";
import LiveChart from "../components/LiveChart";
import PredictionLog from "../components/PredictionLog";

import {
  getStats,
  checkHealth
} from "../utils/api";

export default function Dashboard() {

  const [stats, setStats] = useState({
    total_flows: 0,
    benign_count: 0,
    ddos_count: 0,
    average_confidence: 0,
    history: []
  });

  const [backendStatus, setBackendStatus] = useState("Checking...");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState("");

  // Fetch real dashboard data
  async function loadDashboard() {

    try {

      const health = await checkHealth();

      if (health.status !== "healthy") {
        throw new Error("Backend is not healthy.");
      }

      setBackendStatus("Online");

      const response = await getStats();

      setStats(response);
      setError("");
      setLastUpdated(new Date());

    } catch (err) {

      setBackendStatus("Offline");

      setError(
        err.message || "Could not connect to backend."
      );

    } finally {

      setLoading(false);

    }
  }

  // Automatic dashboard refresh
  useEffect(() => {

    loadDashboard();

    const timer = setInterval(() => {
      loadDashboard();
    }, 3000);

    return () => clearInterval(timer);

  }, []);

  // Calculate percentages
  const total = stats.total_flows || 0;

  const benignPercentage = total > 0
    ? (stats.benign_count / total) * 100
    : 0;

  const ddosPercentage = total > 0
    ? (stats.ddos_count / total) * 100
    : 0;

  const confidencePercentage =
    (stats.average_confidence || 0) * 100;

  // Convert backend history into PredictionLog format
  const predictions = (stats.history || []).map(
    (item, index) => ({
      id: item.id || index,
      time: item.time,
      port: item.port ?? 0,
      packets: item.packets ?? 0,
      result: item.prediction === "ddos"
        ? "DDoS"
        : "Benign",
      confidence: Number(item.confidence || 0) * 100,
      model: item.model
    })
  );

  // Prepare chart data from actual prediction history
  const traffic = [...(stats.history || [])]
    .reverse()
    .map((item) => ({
      time: item.time,
      benign: item.prediction === "benign" ? 1 : 0,
      ddos: item.prediction === "ddos" ? 1 : 0
    }));

  if (traffic.length === 0) {
    traffic.push({
      time: "Waiting",
      benign: 0,
      ddos: 0
    });
  }

  const activeModel = stats.history?.[0]?.model || "model_b";

  return (
    <div className="page-content">

      {/* Header */}
      <div className="welcome-section">

        <div>
          <h2>Security Dashboard</h2>

          <p>
            Monitor actual network traffic predictions
            and detect potential DDoS attacks.
          </p>
        </div>

        <button
          className="sample-button"
          onClick={loadDashboard}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>

      </div>

      {/* Backend status */}
      <div className="model-source">

        <span
          className="online-dot"
          style={{
            backgroundColor:
              backendStatus === "Online"
                ? "#22C55E"
                : backendStatus === "Offline"
                  ? "#EF4444"
                  : "#F59E0B"
          }}
        />

        Backend Status:

        <strong>{backendStatus}</strong>

        {lastUpdated && (
          <span>
            {" "} | Last updated: {lastUpdated.toLocaleTimeString()}
          </span>
        )}

      </div>

      {/* Error message */}
      {error && (
        <div className="error-message">
          <strong>Backend Connection Error</strong>
          <p>{error}</p>
          <small>
            Make sure your FastAPI backend is running
            on port 8000.
          </small>
        </div>
      )}

      {/* Statistics */}
      <div className="stats-grid">

        <StatCard
          title="Total Flows Analyzed"
          value={stats.total_flows.toLocaleString()}
          subtitle="Real predictions recorded"
          icon={Activity}
          color="blue"
        />

        <StatCard
          title="Benign Traffic"
          value={stats.benign_count.toLocaleString()}
          subtitle={`${benignPercentage.toFixed(2)}% of analyzed flows`}
          icon={ShieldCheck}
          color="green"
        />

        <StatCard
          title="DDoS Detected"
          value={stats.ddos_count.toLocaleString()}
          subtitle={`${ddosPercentage.toFixed(2)}% of analyzed flows`}
          icon={ShieldAlert}
          color="red"
        />

        <StatCard
          title="Average Confidence"
          value={`${confidencePercentage.toFixed(2)}%`}
          subtitle="Average across recorded predictions"
          icon={Gauge}
          color="amber"
        />

      </div>

      {/* Charts and summary */}
      <div className="dashboard-grid">

        <LiveChart data={traffic} />

        <div className="panel summary-panel">

          <h3>Traffic Summary</h3>

          <p>Real prediction statistics</p>

          <div className="summary-item">
            <span>Benign traffic</span>

            <strong className="green-text">
              {benignPercentage.toFixed(2)}%
            </strong>
          </div>

          <div className="progress-track">
            <div
              className="progress-green"
              style={{
                width: `${benignPercentage}%`
              }}
            />
          </div>

          <div className="summary-item">
            <span>DDoS traffic</span>

            <strong className="red-text">
              {ddosPercentage.toFixed(2)}%
            </strong>
          </div>

          <div className="progress-track">
            <div
              className="progress-red"
              style={{
                width: `${ddosPercentage}%`
              }}
            />
          </div>

          <div className="summary-divider" />

          <div className="summary-item">
            <span>Total predictions</span>
            <strong>{total}</strong>
          </div>

          <div className="summary-item">
            <span>Recent history</span>
            <strong>{predictions.length}</strong>
          </div>

          <div className="summary-item">
            <span>Latest model</span>
            <strong>
              {activeModel.toUpperCase()}
            </strong>
          </div>

          <div className="summary-item">
            <span>Data source</span>
            <strong>Backend API</strong>
          </div>

        </div>

      </div>

      {/* Recent prediction history */}
      <PredictionLog predictions={predictions} />

      {total === 0 && !error && !loading && (
        <div className="panel">
          <h3>No predictions recorded yet</h3>

          <p>
            Go to Single Prediction or Batch Prediction,
            analyze some network traffic, and return here.
            Your actual results will appear automatically.
          </p>
        </div>
      )}

    </div>
  );
}
