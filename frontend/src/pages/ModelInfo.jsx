
import { useEffect, useState } from "react";

import { getModelInfo, getFeatureImportance } from "../utils/api";
import ChartCard from "../components/ChartCard";
import { RankedBars } from "../components/charts";
import {
  TEST_SET,
  MODEL_METRICS,
  FINGERPRINT_FEATURES
} from "../utils/modelMetrics";

export default function ModelInfo() {

  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [importance, setImportance] = useState(null);

  async function loadInfo() {

    setLoading(true);
    setError("");

    try {
      const response = await getModelInfo();

      setInfo(response);

      try {
        setImportance(await getFeatureImportance());
      } catch {
        setImportance(null);
      }

    } catch (err) {
      setError(
        err.message || "Could not load model information."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInfo();
  }, []);

  if (loading && !info) {
    return (
      <div className="page">
        <div aria-busy="true" aria-label="Loading models">
          <div className="skeleton" style={{ width: "30%", height: "2rem" }} />
          <div className="skeleton" style={{ width: "100%", marginTop: "var(--s4)" }} />
        </div>
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="page">
        <div className="notice is-error" role="alert">
          <strong>Can&rsquo;t load model details</strong>
          <p>{error}</p>
        </div>

        <button type="button" className="btn" onClick={loadInfo}>
          Try again
        </button>
      </div>
    );
  }

  const models = info?.models || {};
  const keys = Object.keys(models);
  const activeModel = info?.active_model;

  // Union of feature names, in the order the first model lists them,
  // so the two models can be compared row by row.
  const allFeatures = [];
  keys.forEach((key) => {
    (models[key].feature_names || []).forEach((name) => {
      if (!allFeatures.includes(name)) allFeatures.push(name);
    });
  });

  const has = (key, name) =>
    (models[key].feature_names || []).includes(name);

  return (
    <div className="page">

      <header className="page-head">
        <div>
          <h1>Models</h1>
          <p>
            What each trained model is, and which flow features it reads.
            {activeModel && models[activeModel] && (
              <> The backend reports {models[activeModel].name} as its default.</>
            )}
          </p>
        </div>

        <button
          type="button"
          className="btn"
          onClick={loadInfo}
          disabled={loading}
        >
          {loading ? "Loading…" : "Reload"}
        </button>
      </header>

      {error && (
        <div className="notice is-error" role="alert">
          <strong>Reload failed</strong>
          <p>{error} Showing the last details that loaded.</p>
        </div>
      )}

      <section className="section" aria-labelledby="side-h">
        <div className="section-title">
          <h2 id="side-h">Side by side</h2>
        </div>

        <div className="table-scroll" style={{ maxHeight: "none" }}>
          <table className="compare">
            <thead>
              <tr>
                <th>&nbsp;</th>
                {keys.map((key) => (
                  <th key={key}>{models[key].name}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              <tr>
                <td>Algorithm</td>
                {keys.map((key) => (
                  <td key={key}>{models[key].algorithm}</td>
                ))}
              </tr>
              <tr>
                <td>Input features</td>
                {keys.map((key) => (
                  <td key={key} className="mono">{models[key].features}</td>
                ))}
              </tr>
              <tr>
                <td>Classes</td>
                {keys.map((key) => (
                  <td key={key} className="mono">
                    {(models[key].classes || []).join(" / ") || "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="quality-h">
        <div className="section-title">
          <h2 id="quality-h">Test results</h2>
          <span className="aside">
            {TEST_SET.flows.toLocaleString()} held-out flows ·{" "}
            {TEST_SET.benign.toLocaleString()} benign, {TEST_SET.ddos.toLocaleString()} DDoS
          </span>
        </div>

        <div className="quality">
          {keys.map((key) => {
            const metrics = MODEL_METRICS[key];
            if (!metrics) return null;

            return (
              <div key={key}>
                <div className="label">{models[key].name} accuracy</div>
                <div className="figure">{(metrics.accuracy * 100).toFixed(2)}%</div>
                <div className="label">macro F1 {metrics.f1Macro.toFixed(5)}</div>
              </div>
            );
          })}
        </div>

        <div className="finding">
          <strong>Read the gap with care.</strong> Model A also reads{" "}
          {FINGERPRINT_FEATURES.join(", ")}, which the notebook flags as
          lab fingerprints of the CICDDoS2019 capture. Model B drops them and
          scores lower, but depends less on how the dataset was recorded.
          The notebook concludes the classes are very separable because of
          the controlled lab conditions, so expect lower numbers on other
          traffic.
        </div>

        <p className="chart-note">
          Numbers copied from {TEST_SET.source}. They were not re-measured by this app.
        </p>
      </section>

      <section className="section" aria-labelledby="imp-h">
        <div className="section-title">
          <h2 id="imp-h">What each model relies on</h2>
          <span className="aside">Share of the model&rsquo;s learned importance, top 10</span>
        </div>

        <div className="chart-grid">
          {keys.map((key) => {
            const item = importance?.[key];
            const top = (item?.features || []).slice(0, 10).map((f) => ({
              feature: f.feature,
              importance: f.importance
            }));

            return (
              <ChartCard
                key={key}
                title={`${models[key].name} · ${models[key].algorithm}`}
                tall
                empty={
                  !item?.available &&
                  "Importance isn't available for this model."
                }
                note={
                  models[key].algorithm === "LightGBM"
                    ? "LightGBM importance counts how often a feature is used to split. It is not a causal effect."
                    : "Random forest importance is how much a feature reduces impurity across the trees. It is not a causal effect."
                }
                table={{
                  columns: ["Feature", "Importance"],
                  rows: top.map((f) => [f.feature, `${(f.importance * 100).toFixed(1)}%`])
                }}
              >
                <RankedBars
                  data={top}
                  labelKey="feature"
                  valueKey="importance"
                  name="Importance"
                  format={(v) => `${(v * 100).toFixed(1)}%`}
                />
              </ChartCard>
            );
          })}
        </div>
      </section>

      <section className="section" aria-labelledby="feat-h">
        <div className="section-title">
          <h2 id="feat-h">Features read</h2>
          <span className="aside">
            {allFeatures.length} distinct across both models
          </span>
        </div>

        <div className="table-scroll">
          <table className="compare">
            <thead>
              <tr>
                <th>Feature</th>
                {keys.map((key) => (
                  <th key={key}>{models[key].name}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {allFeatures.map((name) => (
                <tr key={name}>
                  <td className="feature">
                    {name}
                    {FINGERPRINT_FEATURES.includes(name) && (
                      <span style={{ color: "var(--ink-3)", fontFamily: "var(--font-sans)" }}> · lab fingerprint</span>
                    )}
                  </td>
                  {keys.map((key) =>
                    has(key, name) ? (
                      <td key={key} className="yes">
                        <span aria-hidden="true">●</span>
                        <span className="sr-only">used</span>
                      </td>
                    ) : (
                      <td key={key} className="no">
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">not used</span>
                      </td>
                    )
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}
