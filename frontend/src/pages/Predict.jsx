
import { useState } from "react";
import { sampleBenign, sampleDdos } from "../utils/sampleData";
import { predictFlow, compareModels, explainFlow } from "../utils/api";
import { MODEL_FEATURES, MODEL_DETAILS } from "../utils/featureConfig";
import PredictionBadge from "../components/PredictionBadge";
import ModelSelector from "../components/ModelSelector";
import ChartCard from "../components/ChartCard";
import { EffectBars } from "../components/charts";

function fill(data) {
  const values = {};

  MODEL_FEATURES.model_a.forEach((name) => {
    values[name] = data[name] ?? 0;
  });

  return values;
}

function numericValues(features, names) {
  const numeric = {};

  for (const name of names) {
    const value = Number(features[name]);

    if (features[name] === "" || !Number.isFinite(value)) {
      throw new Error(`Please enter a valid number for ${name}.`);
    }

    numeric[name] = value;
  }

  return numeric;
}

export default function Predict() {
  const [model, setModel] = useState("model_b");

  // Always holds every Model A field (Model B reads a subset), so values
  // survive switching models and both models can be compared.
  const [features, setFeatures] = useState(() => fill(sampleBenign));

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [comparison, setComparison] = useState(null);
  const [comparing, setComparing] = useState(false);
  const [explanation, setExplanation] = useState(null);
  const [explainError, setExplainError] = useState("");

  const selectedFeatures = MODEL_FEATURES[model];

  function clearOutputs() {
    setResult(null);
    setError("");
    setComparison(null);
    setExplanation(null);
    setExplainError("");
  }

  function changeModel(newModel) {
    setModel(newModel);
    clearOutputs();
  }

  function loadSample(data) {
    setFeatures(fill(data));
    clearOutputs();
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
    clearOutputs();

    try {
      const numericFeatures = numericValues(features, selectedFeatures);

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

      // The verdict is already on screen; the explanation can arrive later.
      const baseline = {};
      selectedFeatures.forEach((name) => {
        baseline[name] = sampleBenign[name] ?? 0;
      });

      explainFlow(numericFeatures, baseline, model)
        .then(setExplanation)
        .catch((err) => setExplainError(err.message || "No explanation available."));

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

  async function handleCompare() {
    setComparing(true);
    setComparison(null);
    setError("");

    try {
      const all = numericValues(features, MODEL_FEATURES.model_a);
      setComparison(await compareModels(all));
    } catch (err) {
      setError(err.message || "Could not compare the models.");
    } finally {
      setComparing(false);
    }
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

          <div className="compare-result">
            <button
              type="button"
              className="btn btn-quiet"
              onClick={handleCompare}
              disabled={comparing || loading || model !== "model_a"}
              aria-describedby="compare-hint"
            >
              {comparing ? "Comparing…" : "Compare both models"}
            </button>

            {model !== "model_a" && (
              <p id="compare-hint" className="chart-note">
                Select Model A first. Comparing needs its 27 values.
              </p>
            )}

            {comparison && (
              <div role="status" style={{ marginTop: "var(--s3)" }}>
                <p className="head">
                  {comparison.agree ? "Both models agree" : "The models disagree"}
                </p>

                {Object.entries(comparison.results).map(([key, item]) => (
                  <div className="row" key={key}>
                    <span>{MODEL_DETAILS[key]?.name || key}</span>
                    <span>
                      <PredictionBadge result={item.prediction} />{" "}
                      <span className="mono">{(item.confidence * 100).toFixed(1)}%</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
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

      {(explanation || explainError) && (
        <section className="section" id="why" aria-labelledby="why-h">
          <div className="section-title">
            <h2 id="why-h">Why this verdict</h2>
            <span className="aside">Top features, in probability points</span>
          </div>

          {explainError && (
            <p className="chart-note">{explainError}</p>
          )}

          {explanation && explanation.effects.every((e) => Math.abs(e.effect) < 0.02) && (
            <p className="chart-note" style={{ marginBottom: "var(--s3)" }}>
              No single value moves this verdict by more than 2 points. The
              signal is spread across many features, or the benign sample
              value would still give the same result.
            </p>
          )}

          {explanation && (
            <ChartCard
              title="What moved the DDoS probability"
              sub="Each bar: how far the DDoS probability falls if that one value were a typical benign one"
              legend={[
                { label: "Pushes toward DDoS", color: "var(--attack)" },
                { label: "Pushes toward benign", color: "var(--benign)" }
              ]}
              note="Measured on this model by swapping one feature at a time with the Benign sample value. It describes this flow, not the model overall."
              tall
              table={{
                columns: ["Feature", "Entered", "Benign sample", "Effect (pts)"],
                rows: explanation.effects.map((e) => [
                  e.feature,
                  e.value,
                  e.baseline,
                  (e.effect * 100).toFixed(1)
                ])
              }}
            >
              <EffectBars data={explanation.effects} />
            </ChartCard>
          )}
        </section>
      )}
    </div>
  );
}
