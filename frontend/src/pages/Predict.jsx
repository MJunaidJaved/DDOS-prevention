
import { useState, useEffect } from "react";

import {
  Activity,
  RotateCcw,
  ShieldCheck,
  ShieldAlert
} from "lucide-react";

import { sampleBenign, sampleDdos } from "../utils/sampleData";
import { predictFlow } from "../utils/api";
import { MODEL_FEATURES, MODEL_DETAILS } from "../utils/featureConfig";
import ModelSelector from "../components/ModelSelector";

export default function Predict({
  selectedModel = "model_b",
  setSelectedModel
}) {

  const model = selectedModel;

  const [features, setFeatures] = useState({
    ...sampleBenign
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selectedFeatures = MODEL_FEATURES[model];

  // Update features whenever the global model changes
  useEffect(() => {

    setFeatures((old) => {

      const updated = {};

      selectedFeatures.forEach((name) => {
        updated[name] = old[name] ?? sampleBenign[name] ?? 0;
      });

      return updated;
    });

    setResult(null);
    setError("");

  }, [model]);

  // Change global model
  function changeModel(newModel) {

    if (setSelectedModel) {
      setSelectedModel(newModel);
    }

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

  return (

    <div className="page-content">

      <div className="welcome-section">

        <div>

          <h2>Single Prediction</h2>

          <p>
            Analyze individual network flows using machine learning.
          </p>

        </div>

        <span className="demo-tag">
          {MODEL_DETAILS[model].name.toUpperCase()}
        </span>

      </div>

      <ModelSelector
        model={model}
        setModel={changeModel}
        disabled={loading}
      />

      <div className="panel prediction-panel">

        <div className="panel-heading">

          <div>

            <h3>Network Flow Features</h3>

            <p>
              Enter values for {MODEL_DETAILS[model].name}.
              {" "}{selectedFeatures.length} features required.
            </p>

          </div>

          <Activity color="#60A5FA" />

        </div>

        <div className="sample-buttons">

          <button
            type="button"
            className="sample-button benign-sample"
            onClick={() => loadSample(sampleBenign)}
            disabled={loading}
          >

            <ShieldCheck size={16} />
            Load Sample Benign

          </button>

          <button
            type="button"
            className="sample-button ddos-sample"
            onClick={() => loadSample(sampleDdos)}
            disabled={loading}
          >

            <ShieldAlert size={16} />
            Load Sample DDoS

          </button>

          <button
            type="button"
            className="sample-button reset-button"
            onClick={resetForm}
            disabled={loading}
          >

            <RotateCcw size={16} />
            Reset

          </button>

        </div>

        <form onSubmit={handlePredict}>

          <div className="features-grid">

            {selectedFeatures.map((name) => (

              <label
                className="feature-field"
                key={name}
              >

                <span>{name}</span>

                <input
                  type="number"
                  step="any"
                  value={features[name] ?? ""}
                  onChange={(e) =>
                    handleChange(name, e.target.value)
                  }
                  required
                  disabled={loading}
                />

              </label>

            ))}

          </div>

          <div className="prediction-actions">

            <button
              type="submit"
              className="predict-button"
              disabled={loading}
            >

              {loading
                ? "Analyzing Traffic..."
                : "Analyze Network Traffic"}

            </button>

          </div>

        </form>

      </div>

      {error && (

        <div className="error-message">

          <strong>Prediction Error</strong>

          <p>{error}</p>

          <small>
            Check that your FastAPI backend is running
            on localhost:8000.
          </small>

        </div>

      )}

      {result && (

        <div className="panel result-panel">

          <h3>Prediction Result</h3>

          <div className="result-content">

            <div>

              <p>Classification</p>

              <h2 className={
                isAttack ? "red-text" : "green-text"
              }>

                {result.prediction.toUpperCase()}

              </h2>

            </div>

            <div>

              <p>Confidence</p>

              <h2>

                {Number.isFinite(Number(result.confidence))
                  ? `${(
                      Number(result.confidence) * 100
                    ).toFixed(2)}%`
                  : "Unavailable"}

              </h2>

            </div>

          </div>

          <div className="summary-item">

            <span>Detection Model</span>

            <strong>
              {MODEL_DETAILS[result.model]?.name || result.model}
            </strong>

          </div>

          <div className="summary-item">

            <span>Algorithm</span>

            <strong>
              {MODEL_DETAILS[result.model]?.algorithm || "Unknown"}
            </strong>

          </div>

          <details>

            <summary>View raw API response</summary>

            <pre>
              {JSON.stringify(result.raw, null, 2)}
            </pre>

          </details>

        </div>

      )}

    </div>

  );

}
