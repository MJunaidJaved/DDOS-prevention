
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import PredictionLog from "../components/PredictionLog";

import { MODEL_DETAILS } from "../utils/featureConfig";
import ChartCard from "../components/ChartCard";
import { VerdictBars, VERDICT_LEGEND } from "../components/charts";
import {
  getAnalytics,
  getStats,
  checkHealth
} from "../utils/api";

const RULE_KEY = "ddos-guard-alert-rule";
const DEFAULT_RULE = { enabled: true, percent: 30, window: 20 };

function loadRule() {
  try {
    return { ...DEFAULT_RULE, ...JSON.parse(localStorage.getItem(RULE_KEY)) };
  } catch {
    return DEFAULT_RULE;
  }
}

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
  const [analytics, setAnalytics] = useState(null);
  const [rule, setRule] = useState(loadRule);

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

      try {
        setAnalytics(await getAnalytics());
      } catch {
        setAnalytics(null);
      }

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
    port: item.port,
    packets: item.packets ?? 0,

    result: item.prediction?.toLowerCase() === "ddos"
      ? "DDoS"
      : "Benign",

    confidence: item.confidence <= 1
      ? Number(item.confidence || 0) * 100
      : Number(item.confidence || 0),

    model: MODEL_DETAILS[item.model]?.name || item.model || "Unknown"
  }));

  function updateRule(change) {
    const next = { ...rule, ...change };
    setRule(next);
    localStorage.setItem(RULE_KEY, JSON.stringify(next));
  }

  // Alert rule: share of DDoS verdicts among the latest flows
  const windowFlows = predictions.slice(0, rule.window);
  const windowDdos = windowFlows.filter((item) => item.result === "DDoS").length;
  const windowShare = windowFlows.length > 0
    ? (windowDdos / windowFlows.length) * 100
    : 0;
  const alerting =
    rule.enabled && windowFlows.length >= 5 && windowShare > rule.percent;

  const timelineHasData = analytics?.timeline?.some((b) => b.benign + b.ddos > 0);
  const portsHaveData = analytics?.ports?.length > 0;
  const confidenceHasData = analytics?.confidence?.some((b) => b.benign + b.ddos > 0);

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
            Every flow the models have classified. History is stored by the
            backend and survives restarts. Refreshes every 3 seconds.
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

      {alerting && (
        <div className="alert-banner" role="alert">
          <strong>DDoS share is above your threshold</strong>
          <span>
            {windowDdos} of the last {windowFlows.length} flows
            ({windowShare.toFixed(0)}%) were DDoS. Your rule is {rule.percent}%.
          </span>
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

              <details className="no-print">
                <summary>Alert rule</summary>

                <div className="rule-form">
                  <label>
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) => updateRule({ enabled: e.target.checked })}
                    />
                    Warn me when DDoS is above
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    aria-label="DDoS percent threshold"
                    value={rule.percent}
                    onChange={(e) =>
                      updateRule({ percent: Math.min(100, Math.max(1, Number(e.target.value) || 1)) })
                    }
                  />
                  <span>% of the last</span>
                  <input
                    type="number"
                    min="5"
                    max="50"
                    aria-label="Number of recent flows"
                    value={rule.window}
                    onChange={(e) =>
                      updateRule({ window: Math.min(50, Math.max(5, Number(e.target.value) || 5)) })
                    }
                  />
                  <span>flows</span>
                </div>
              </details>
            </div>
          </section>

          <section className="section" aria-labelledby="charts-h">
            <div className="section-title">
              <h2 id="charts-h">Activity</h2>
              <span className="aside">From every stored verdict</span>
            </div>

            <div className="chart-grid">
              <ChartCard
                wide
                title="Verdicts per minute"
                sub="Last 60 minutes"
                legend={VERDICT_LEGEND}
                empty={!timelineHasData && "No flows classified in the last hour."}
                table={analytics && {
                  columns: ["Minute", "Benign", "DDoS"],
                  rows: analytics.timeline
                    .filter((b) => b.benign + b.ddos > 0)
                    .map((b) => [b.time, b.benign, b.ddos])
                }}
              >
                {analytics && <VerdictBars data={analytics.timeline} xKey="time" />}
              </ChartCard>

              <ChartCard
                title="How sure the models are"
                sub="Flows by confidence of the verdict"
                legend={VERDICT_LEGEND}
                empty={!confidenceHasData && "No data yet."}
                table={analytics && {
                  columns: ["Confidence", "Benign", "DDoS"],
                  rows: analytics.confidence.map((b) => [b.range, b.benign, b.ddos])
                }}
              >
                {analytics && <VerdictBars data={analytics.confidence} xKey="range" interval={1} />}
              </ChartCard>

              <ChartCard
                title="Destination ports"
                sub="Most seen ports, by verdict"
                legend={VERDICT_LEGEND}
                empty={!portsHaveData && "No flow with a port yet."}
                note={
                  analytics?.flows_without_port > 0
                    ? `${analytics.flows_without_port.toLocaleString()} flows are left out: Model B doesn't read the destination port.`
                    : undefined
                }
                table={analytics && {
                  columns: ["Port", "Benign", "DDoS"],
                  rows: analytics.ports.map((b) => [b.port, b.benign, b.ddos])
                }}
              >
                {analytics && <VerdictBars data={analytics.ports} xKey="port" interval={0} />}
              </ChartCard>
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
              <span className="aside">
                Newest first · <Link to="/history">Full history</Link>
              </span>
            </div>

            <PredictionLog predictions={predictions} />
          </section>
        </>
      )}
    </div>
  );
}
