// Held-out test results copied from notebooks/pipeline-model.ipynb
// (60/40 stratified split of CICDDoS2019, random_state=42).
// Update these by hand if the models are retrained.

export const TEST_SET = {
  flows: 3545454,
  benign: 1954531,
  ddos: 1590923,
  source: "notebooks/pipeline-model.ipynb"
};

export const MODEL_METRICS = {
  model_a: { accuracy: 0.99984, f1Macro: 0.99984 },
  model_b: { accuracy: 0.99572, f1Macro: 0.99567 }
};

// What the notebook concludes about the dataset and the two models.
export const FINGERPRINT_FEATURES = [
  "Fwd Seg Size Min",
  "Init Bwd Win Byts",
  "Init Fwd Win Byts",
  "Dst Port",
  "Protocol"
];
