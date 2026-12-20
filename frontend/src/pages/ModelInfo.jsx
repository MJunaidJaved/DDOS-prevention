
import { useEffect, useState } from "react";

import {
  BrainCircuit,
  Database,
  Layers,
  Target,
  RefreshCw,
  CheckCircle,
  AlertCircle
} from "lucide-react";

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
      <div className="page-content">
        <div className="panel">
          <h3>Loading model information...</h3>
        </div>
      </div>
    );
  }

  if (error && !info) {
    return (
      <div className="page-content">
        <div className="panel">
          <AlertCircle color="#ff5c67" />
          <h3>Unable to load models</h3>
          <p>{error}</p>

          <button
            className="sample-button"
            onClick={loadInfo}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const models = info?.models || {};

  const activeModel = info?.active_model || "model_b";

  return (
    <div className="page-content">

      <div className="welcome-section">

        <div>
          <h2>Model Information</h2>

          <p>
            Explore trained machine learning models
            and their configuration.
          </p>
        </div>

        <button
          className="sample-button"
          onClick={loadInfo}
          disabled={loading}
        >
          <RefreshCw size={15} />

          {loading ? "Loading..." : "Refresh"}
        </button>

      </div>

      <div className="model-source">
        <span className="online-dot" />

        Information source:

        <strong>Live Backend</strong>
      </div>

      <div className="model-overview">

        <div className="panel model-active">

          <BrainCircuit
            size={28}
            color="#60A5FA"
          />

          <p>Active Model</p>

          <h2>
            {models[activeModel]?.name || "Model B"}
          </h2>

          <span>
            {models[activeModel]?.features || 21}
            {" "}selected features
          </span>

        </div>

        <div className="panel model-active">

          <Database
            size={28}
            color="#22C55E"
          />

          <p>Available Models</p>

          <h2>
            {Object.keys(models).length}
          </h2>

          <span>
            Trained classification models
          </span>

        </div>

      </div>

      <div className="panel">

        <div className="panel-heading">

          <div>
            <h3>Model Comparison</h3>

            <p>
              Comparison of both trained models.
            </p>
          </div>

          <Layers color="#60A5FA" />

        </div>

        <div className="table-wrapper">

          <table>

            <thead>
              <tr>
                <th>MODEL DETAILS</th>
                <th>MODEL A</th>
                <th>MODEL B</th>
              </tr>
            </thead>

            <tbody>

              <tr>
                <td>Algorithm</td>
                <td>
                  {models.model_a?.algorithm || "N/A"}
                </td>
                <td>
                  {models.model_b?.algorithm || "N/A"}
                </td>
              </tr>

              <tr>
                <td>Features</td>
                <td>
                  {models.model_a?.features ?? "N/A"}
                </td>
                <td>
                  {models.model_b?.features ?? "N/A"}
                </td>
              </tr>

              <tr>
                <td>Classes</td>
                <td>
                  {models.model_a?.classes?.join(", ") || "N/A"}
                </td>
                <td>
                  {models.model_b?.classes?.join(", ") || "N/A"}
                </td>
              </tr>

              <tr>
                <td>Status</td>
                <td>
                  <span className="green-text">
                    <CheckCircle size={14} />
                    Loaded
                  </span>
                </td>
                <td>
                  <span className="green-text">
                    <CheckCircle size={14} />
                    Loaded
                  </span>
                </td>
              </tr>

            </tbody>

          </table>

        </div>

      </div>

      <div className="model-metrics-grid">

        {Object.entries(models).map(
          ([key, model]) => (

            <div className="panel metric-card" key={key}>

              <BrainCircuit
                color="#60A5FA"
                size={23}
              />

              <p>{model.name}</p>

              <h2>{model.features}</h2>

              <span>Input features</span>

              <p>{model.algorithm}</p>

              {key === activeModel && (
                <span className="green-text">
                  Active Model
                </span>
              )}

            </div>

          )
        )}

      </div>

      <div className="panel">

        <div className="panel-heading">

          <div>
            <h3>Model A – Random Forest</h3>

            <p>
              Full feature model with 27 input features.
            </p>
          </div>

          <Target color="#60A5FA" />

        </div>

        <div className="feature-list">

          {models.model_a?.feature_names?.map(
            (feature, index) => (
              <div
                className="feature-item"
                key={feature}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {feature}
              </div>
            )
          )}

        </div>

      </div>

      <div className="panel">

        <div className="panel-heading">

          <div>
            <h3>Model B – LightGBM</h3>

            <p>
              Clean feature model with 21 input features.
            </p>
          </div>

          <Database color="#22C55E" />

        </div>

        <div className="feature-list">

          {models.model_b?.feature_names?.map(
            (feature, index) => (
              <div
                className="feature-item"
                key={feature}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {feature}
              </div>
            )
          )}

        </div>

      </div>

      <div className="panel">

        <h3>Classification Output</h3>

        <p>
          Both models classify network traffic into
          the following categories.
        </p>

        <div className="summary-item">
          <span>Benign</span>

          <strong className="green-text">
            Normal Network Traffic
          </strong>
        </div>

        <div className="summary-item">
          <span>DDoS</span>

          <strong className="red-text">
            Malicious Network Traffic
          </strong>
        </div>

      </div>

      {error && (
        <div className="batch-error">
          {error}
        </div>
      )}

    </div>
  );
}
