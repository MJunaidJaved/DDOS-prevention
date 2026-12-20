
export default function ModelSelector({
  model,
  setModel,
  disabled = false
}) {
  return (
    <div className="panel" style={{ marginBottom: "20px" }}>
      <div className="panel-heading">
        <div>
          <h3>Select Detection Model</h3>
          <p>Choose which trained model will analyze traffic.</p>
        </div>
      </div>

      <select
        value={model}
        disabled={disabled}
        onChange={(e) => setModel(e.target.value)}
        style={{
          width: "100%",
          padding: "13px",
          background: "#111C30",
          color: "#E2E8F0",
          border: "1px solid #334155",
          borderRadius: "8px",
          fontSize: "14px",
          cursor: "pointer"
        }}
      >
        <option value="model_a">
          Model A - Random Forest (27 Features)
        </option>

        <option value="model_b">
          Model B - LightGBM (21 Features)
        </option>
      </select>
    </div>
  );
}
