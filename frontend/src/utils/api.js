
const API_BASE_URL = "http://127.0.0.1:8000";

// Common response handler
async function handleResponse(response) {
  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Invalid response from backend.");
  }

  if (!response.ok) {
    throw new Error(
      data.detail || "Something went wrong."
    );
  }

  return data;
}

// Check backend connection
export async function checkHealth() {
  const response = await fetch(
    `${API_BASE_URL}/api/health`
  );

  return handleResponse(response);
}

// Single prediction
export async function predictFlow(
  features,
  model = "model_b"
) {
  const response = await fetch(
    `${API_BASE_URL}/api/predict`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        features,
        model,
      }),
    }
  );

  return handleResponse(response);
}

// Batch prediction
export async function predictBatch(
  file,
  model = "model_b"
) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${API_BASE_URL}/api/predict-batch?model=${model}`,
    {
      method: "POST",
      body: formData,
    }
  );

  return handleResponse(response);
}

// Model information
export async function getModelInfo() {
  const response = await fetch(
    `${API_BASE_URL}/api/model-info`
  );

  return handleResponse(response);
}

// Dashboard statistics
export async function getStats() {
  const response = await fetch(
    `${API_BASE_URL}/api/stats`
  );

  return handleResponse(response);
}

// Aggregated charts data (timeline, confidence, ports)
export async function getAnalytics() {
  const response = await fetch(`${API_BASE_URL}/api/analytics`);

  return handleResponse(response);
}

// Stored prediction history with filters
export async function getHistory({
  limit = 50,
  offset = 0,
  verdict = "",
  model = "",
  port = ""
} = {}) {
  const params = new URLSearchParams({ limit, offset });

  if (verdict) params.set("verdict", verdict);
  if (model) params.set("model", model);
  if (port !== "") params.set("port", port);

  const response = await fetch(
    `${API_BASE_URL}/api/history?${params}`
  );

  return handleResponse(response);
}

// Feature importance read from the trained models
export async function getFeatureImportance() {
  const response = await fetch(
    `${API_BASE_URL}/api/feature-importance`
  );

  return handleResponse(response);
}

// Run both models on the same flow
export async function compareModels(features) {
  const response = await fetch(`${API_BASE_URL}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ features })
  });

  return handleResponse(response);
}

// Which features moved one verdict
export async function explainFlow(features, baseline, model) {
  const response = await fetch(`${API_BASE_URL}/api/explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ features, baseline, model })
  });

  return handleResponse(response);
}
