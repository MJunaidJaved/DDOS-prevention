
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import PredictionLog from "../components/PredictionLog";

import { MODEL_DETAILS } from "../utils/featureConfig";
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

    model: MODEL_DETAILS[item.model]?.name || item.model || "Unknown"
  }));

  // Oldest first, so the tick strip reads left to right through time
  const ticks = [...predictions].reverse();

  const activeModel =
    stats.history.length > 0
      ? stats.history[0].model || "model_b"
      : "model_b";

  return (
    <div className="page">

      <header className="page-head">
        <div>
          <h1>Verdicts</h1>
          <p>
            Every flow the models have classified since the backend
            started. Refreshes every 3 seconds.
          </p>
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={() => loadDashboard(true)}
            disabled={isRefreshing || loading}
          >
            {isRefreshing ? "Refreshing…" : "Refresh now"}
          </button>
        </div>
      </header>

      {error && (
        <div className="notice is-error" role="alert">
          <strong>Can&rsquo;t reach the backend</strong>
          <p>
            {error} Start it with <span className="mono">uvicorn main:app</span>{" "}
            from the backend folder; the API is expected on port 8000.
          </p>
        </div>
      )}

      {loading && (
        <div aria-busy="true" aria-label="Loading verdicts">
          <div className="skeleton" style={{ width: "40%", height: "4rem" }} />
          <div className="skeleton" style={{ width: "100%", marginTop: "var(--s4)" }} />
        </div>
      )}

      {!loading && total === 0 && !error && (
        <div className="empty">
          <strong>No flows classified yet</strong>
          Run one flow from <Link to="/predict">One flow</Link> or upload a
          file in <Link to="/batch">CSV batch</Link>. Verdicts show up here
          as soon as the backend records them.
        </div>
      )}

      {total > 0 && (
        <>
          <section className="section readout" aria-label="Totals">
            <div className="readout-total">
              <div className="figure">{total.toLocaleString()}</div>
              <div className="label">flows classified</div>
            </div>

            <div>
              <div
                className="split-bar"
                role="img"
                aria-label={`${benignPercentage.toFixed(1)}% benign, ${ddosPercentage.toFixed(1)}% DDoS`}
              >
                <span className="benign" style={{ width: `${benignPercentage}%` }} />
                <span className="ddos" style={{ width: `${ddosPercentage}%` }} />
              </div>

              <div className="split-legend">
                <div>
                  <span className="n is-benign">{stats.benign_count.toLocaleString()}</span>
                  <span className="t">benign · {benignPercentage.toFixed(1)}%</span>
                </div>
                <div>
                  <span className="n is-attack">{stats.ddos_count.toLocaleString()}</span>
                  <span className="t">DDoS · {ddosPercentage.toFixed(1)}%</span>
                </div>
              </div>

              <dl className="facts">
                <div>
                  <dt>Mean confidence</dt>
                  <dd>{confidencePercentage.toFixed(1)}%</dd>
                </div>
                <div>
                  <dt>Latest model</dt>
                  <dd>{MODEL_DETAILS[activeModel]?.name || activeModel}</dd>
                </div>
                {lastUpdated && (
                  <div>
                    <dt>Updated</dt>
                    <dd>{lastUpdated.toLocaleTimeString()}</dd>
                  </div>
                )}
              </dl>
            </div>
          </section>

          <section className="section" aria-labelledby="recent-h">
            <div className="section-title">
              <h2 id="recent-h">Last {ticks.length} flows</h2>
              <span className="aside">One bar per flow, taller means more confident</span>
            </div>

            <ul className="ticks" aria-label="Recent verdicts, oldest first">
              {ticks.map((item) => (
                <li
                  key={item.id}
                  className={item.result === "DDoS" ? "ddos" : ""}
                  style={{ height: `${Math.min(100, Math.max(12, 12 + ((item.confidence - 50) / 50) * 88))}%` }}
                  title={`${item.time} · ${item.result} · ${item.confidence.toFixed(1)}%`}
                />
              ))}
            </ul>

            <div className="ticks-caption">
              <span>{ticks[0]?.time}</span>
              <span>{ticks[ticks.length - 1]?.time}</span>
            </div>
          </section>

          <section className="section" aria-labelledby="log-h">
            <div className="section-title">
              <h2 id="log-h">Log</h2>
              <span className="aside">Newest first</span>
            </div>

            <PredictionLog predictions={predictions} />
          </section>
        </>
      )}
    </div>
  );
}
