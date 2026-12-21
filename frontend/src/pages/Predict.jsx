
import { useState } from "react";
import { sampleBenign, sampleDdos } from "../utils/sampleData";
import { predictFlow } from "../utils/api";
import { MODEL_FEATURES, MODEL_DETAILS } from "../utils/featureConfig";
import ModelSelector from "../components/ModelSelector";

export default function Predict() {
  const [model, setModel] = useState("model_b");

  const [features, setFeatures] = useState({
    ...sampleBenign
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedFeatures = MODEL_FEATURES[model];

  function changeModel(newModel) {
    setModel(newModel);

    setFeatures((old) => {
      const updated = {};

      MODEL_FEATURES[newModel].forEach((name) => {
        updated[name] = old[name] ?? sampleBenign[name] ?? 0;
      });

      return updated;
    });

    setResult(null);
    setError("");
  }

  function loadSample(data) {
    const updated = {};

    selectedFeatures.forEach((name) => {
      updated[name] = data[name] ?? 0;
    });

    setFeatures(updated);
    setResult(null);
    setError("");
  }

  function handleChange(name, value) {
    setFeatures((old) => ({
      ...old,
      [name]: value
    }));
  }

  async function handlePredict(e) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const numericFeatures = {};

      for (const name of selectedFeatures) {
        const value = Number(features[name]);

        if (
          features[name] === "" ||
          !Number.isFinite(value)
        ) {
          throw new Error(
            `Please enter a valid number for ${name}.`
          );
        }

        numericFeatures[name] = value;
      }

      const response = await predictFlow(
        numericFeatures,
        model
      );

      if (!response.prediction) {
        throw new Error(
          "The backend returned an invalid prediction."
        );
      }

      setResult({
        prediction: String(response.prediction),
        confidence: response.confidence,
        model: response.model || model,
        raw: response
      });

    } catch (err) {
      setError(
        err.message ||
        "Could not connect to the prediction server."
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    loadSample(sampleBenign);
  }

  const isAttack =
    result?.prediction.toLowerCase().includes("ddos");

  const confidencePct = result && Number.isFinite(Number(result.confidence))
    ? Number(result.confidence) * 100
    : null;

  return (
    <div className="page">

      <header className="page-head">
        <div>
          <h1>One flow</h1>
          <p>
            Enter the flow features by hand or start from a sample, then
            classify it with {MODEL_DETAILS[model].name}.
          </p>
        </div>
      </header>

      <ModelSelector
        model={model}
        setModel={changeModel}
        disabled={loading}
      />

      <div className="workbench">

        <form id="flow-form" onSubmit={handlePredict}>
          <div className="section-title">
            <h2>Flow features</h2>
            <span className="aside">{selectedFeatures.length} values</span>
          </div>

          <div className="fields">
            {selectedFeatures.map((name) => (
              <label className="field" key={name}>
                <span>{name}</span>

                <input
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={features[name] ?? ""}
                  onChange={(e) => handleChange(name, e.target.value)}
                  required
                  disabled={loading}
                />
              </label>
            ))}
          </div>
        </form>

        <aside className="verdict-panel" aria-label="Classify">
          <h2>Classify</h2>

          <button
            type="submit"
            form="flow-form"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? "Classifying…" : "Classify this flow"}
          </button>

          <div className="samples">
            <p className="label">Fill the form with</p>

            <div className="btn-row">
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => loadSample(sampleBenign)}
                disabled={loading}
              >
                Benign sample
              </button>

              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => loadSample(sampleDdos)}
                disabled={loading}
              >
                DDoS sample
              </button>
            </div>

            <button
              type="button"
              className="link-btn"
              onClick={resetForm}
              disabled={loading}
            >
              Reset form
            </button>
          </div>

          {error && (
            <div className="notice is-error" role="alert" style={{ marginTop: "var(--s4)", marginBottom: 0 }}>
              <strong>Not classified</strong>
              <p>{error}</p>
            </div>
          )}

          {result && (
            <div
              className={`reading ${isAttack ? "ddos" : "benign"}`}
              role="status"
            >
              <div className="word">
                {isAttack ? "DDoS" : "Benign"}
              </div>

              <div className="conf">
                {confidencePct !== null
                  ? `${confidencePct.toFixed(2)}% confidence`
                  : "Confidence unavailable"}
              </div>

              {confidencePct !== null && (
                <div className="meter" aria-hidden="true">
                  <span style={{ width: `${confidencePct}%` }} />
                </div>
              )}

              <dl>
                <div>
                  <dt>Model</dt>
                  <dd>{MODEL_DETAILS[result.model]?.name || result.model}</dd>
                </div>
                <div>
                  <dt>Algorithm</dt>
                  <dd>{MODEL_DETAILS[result.model]?.algorithm || "Unknown"}</dd>
                </div>
              </dl>

              <details>
                <summary>Raw API response</summary>
                <pre>{JSON.stringify(result.raw, null, 2)}</pre>
              </details>
            </div>
          )}
        </aside>

      </div>
    </div>
  );
}
