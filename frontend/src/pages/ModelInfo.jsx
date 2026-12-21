
import { useEffect, useState } from "react";

import { getModelInfo } from "../utils/api";

export default function ModelInfo() {

  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadInfo() {

    setLoading(true);
    setError("");

    try {
      const response = await getModelInfo();

      setInfo(response);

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
                  <td className="feature">{name}</td>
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
