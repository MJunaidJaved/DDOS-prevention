import { MODEL_DETAILS } from "../utils/featureConfig";

export default function ModelSelector({
  model,
  setModel,
  disabled = false
}) {
  return (
    <fieldset className="choice" disabled={disabled}>
      <legend>Model</legend>

      <div className="choice-options">
        {Object.entries(MODEL_DETAILS).map(([key, details]) => (
          <label key={key}>
            <input
              type="radio"
              name="model"
              value={key}
              checked={model === key}
              onChange={() => setModel(key)}
            />
            <span className="name">{details.name}</span>
            <span className="meta">
              {details.algorithm} · {details.features} features
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
