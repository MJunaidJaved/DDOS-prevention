
import { useEffect, useRef, useState } from "react";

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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState("");

  const requestInProgress = useRef(false);

  // Load real dashboard statistics
  async function loadDashboard(manual = false) {
    if (requestInProgress.current) return;

    requestInProgress.current = true;

    if (manual) {
      setIsRefreshing(true);
    }

    try {
      const health = await checkHealth();

      if (health.status !== "healthy") {
        throw new Error("Backend is not healthy.");
      }

      setBackendStatus("Online");

      const response = await getStats();

      if (!response || typeof response !== "object") {
        throw new Error("Invalid statistics received from backend.");
      }

      setStats({
        total_flows: Number(response.total_flows || 0),
        benign_count: Number(response.benign_count || 0),
        ddos_count: Number(response.ddos_count || 0),
        average_confidence: Number(response.average_confidence || 0),
        history: Array.isArray(response.history)
          ? response.history
          : []
      });

      setError("");
      setLastUpdated(new Date());

    } catch (err) {
      setBackendStatus("Offline");

      setError(
        err.message || "Could not connect to backend."
      );

    } finally {
      requestInProgress.current = false;
      setLoading(false);
      setIsRefreshing(false);
    }
  }

  // Initial load and automatic refresh every 3 seconds
  useEffect(() => {
    loadDashboard();

    const timer = setInterval(() => {
      loadDashboard();
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  // Calculate traffic percentages
  const total = stats.total_flows;

  const benignPercentage = total > 0
    ? (stats.benign_count / total) * 100
    : 0;

  const ddosPercentage = total > 0
    ? (stats.ddos_count / total) * 100
    : 0;

  const confidencePercentage =
    stats.average_confidence <= 1
      ? stats.average_confidence * 100
      : stats.average_confidence;

  // Convert history into PredictionLog format
  const predictions = stats.history.map((item, index) => ({
    id: item.id ?? index,
    time: item.time || "Unknown",
    port: item.port ?? 0,
    packets: item.packets ?? 0,

    result: item.prediction?.toLowerCase() === "ddos"
      ? "DDoS"
      : "Benign",

    confidence: item.confidence <= 1
      ? Number(item.confidence || 0) * 100
      : Number(item.confidence || 0),

    model: item.model || "Unknown"
  }));

  // Prepare chart data from real prediction history
  const traffic = [...stats.history]
    .reverse()
    .map((item) => ({
      time: item.time || "Unknown",
      benign: item.prediction?.toLowerCase() === "benign" ? 1 : 0,
      ddos: item.prediction?.toLowerCase() === "ddos" ? 1 : 0
    }));

  if (traffic.length === 0) {
    traffic.push({
      time: "Waiting",
      benign: 0,
      ddos: 0
    });
  }

  const activeModel =
    stats.history.length > 0
      ? stats.history[0].model || "model_b"
      : "model_b";

  return (
    <div className="page-content">

      {/* Dashboard Header */}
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
          onClick={() => loadDashboard(true)}
          disabled={isRefreshing || loading}
        >
          <RefreshCw
            size={15}
            className={isRefreshing ? "spin" : ""}
          />

          {isRefreshing ? "Refreshing..." : "Refresh"}
        </button>

      </div>

      {/* Backend Status */}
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

      {/* Error Message */}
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

      {/* Statistics Cards */}
      <div className="stats-grid">

        <StatCard
          title="Total Flows Analyzed"
          value={total.toLocaleString()}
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

      {/* Chart and Traffic Summary */}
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
                width: `${Math.min(benignPercentage, 100)}%`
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
                width: `${Math.min(ddosPercentage, 100)}%`
              }}
            />
          </div>

          <div className="summary-divider" />

          <div className="summary-item">
            <span>Total predictions</span>
            <strong>{total.toLocaleString()}</strong>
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

      {/* Recent Prediction History */}
      <PredictionLog predictions={predictions} />

      {/* Empty State */}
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

      {/* Initial Loading State */}
      {loading && (
        <div className="panel">
          <p>Loading dashboard statistics...</p>
        </div>
      )}

    </div>
  );
}
