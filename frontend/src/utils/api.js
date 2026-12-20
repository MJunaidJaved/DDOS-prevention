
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
