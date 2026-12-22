
import { useRef, useState } from "react";

import { predictBatch } from "../utils/api";
import { MODEL_FEATURES, MODEL_DETAILS } from "../utils/featureConfig";

import ModelSelector from "../components/ModelSelector";
import ResultsTable from "../components/ResultsTable";
import ChartCard from "../components/ChartCard";
import Replay from "../components/Replay";
import { VerdictBars, VERDICT_LEGEND } from "../components/charts";


const RANGES = 30;

// Group rows into at most RANGES blocks of consecutive rows.
function byRowRange(results) {
  const size = Math.max(1, Math.ceil(results.length / RANGES));
  const blocks = [];

  for (let start = 0; start < results.length; start += size) {
    const block = { range: `${start + 1}–${Math.min(start + size, results.length)}`, benign: 0, ddos: 0 };

    results.slice(start, start + size).forEach((item) => {
      if (String(item.prediction).toLowerCase() === "ddos") block.ddos += 1;
      else block.benign += 1;
    });

    blocks.push(block);
  }

  return { blocks, size };
}

function byConfidence(results) {
  const bins = Array.from({ length: 10 }, (_, i) => ({
    range: `${50 + i * 5}-${55 + i * 5}%`,
    benign: 0,
    ddos: 0
  }));

  results.forEach((item) => {
    const index = Math.min(9, Math.max(0, Math.floor((Number(item.confidence) - 0.5) * 20)));
    bins[index][String(item.prediction).toLowerCase() === "ddos" ? "ddos" : "benign"] += 1;
  });

  return bins;
}

function BatchPredict() {

  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);

  const [model, setModel] = useState("model_b");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [results, setResults] = useState(null);

  const [dragging, setDragging] = useState(false);


  // Select and validate CSV file
  function selectFile(selectedFile) {

    setError("");
    setResults(null);

    if (!selectedFile) return;

    if (!selectedFile.name.toLowerCase().endsWith(".csv")) {

      setFile(null);

      setError("Please select a CSV file.");

      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {

      setFile(null);

      setError("File size must be less than 20 MB.");

      return;
    }

    setFile(selectedFile);
  }


  // Handle drag and drop
  function handleDrop(event) {

    event.preventDefault();

    setDragging(false);

    const droppedFile = event.dataTransfer.files[0];

    selectFile(droppedFile);
  }


  // Run batch prediction
  async function handleUpload() {

    if (!file) {

      setError("Please select a CSV file first.");

      return;
    }

    setLoading(true);

    setError("");

    setResults(null);

    try {

      const response = await predictBatch(file, model);

      if (!response || !Array.isArray(response.results)) {

        throw new Error(
          "Invalid response received from backend."
        );
      }

      setResults(response);

    } catch (err) {

      setError(
        err.message ||
        "Prediction failed. Check your backend connection."
      );

    } finally {

      setLoading(false);
    }
  }


  // Download CSV template
  function downloadTemplate(selectedModel) {

    const headers = MODEL_FEATURES[selectedModel];

    const csvContent = headers.join(",") + "\n";

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = `${selectedModel}-template.csv`;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
  }


  // Escape CSV values
  function escapeCSV(value) {

    const text = String(value ?? "");

    return `"${text.replace(/"/g, '""')}"`;
  }


  // Download prediction results
  function downloadResults() {

    if (!results || !results.results) return;

    const headers = [
      "Row",
      "Prediction",
      "Confidence"
    ];

    const rows = results.results.map((item, index) => [

      item.row ?? index + 1,

      item.prediction,

      item.confidence

    ]);

    const csvContent = [

      headers.join(","),

      ...rows.map(row =>
        row.map(escapeCSV).join(",")
      )

    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "ddos-prediction-results.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);
  }


  // Remove selected file
  function removeFile() {

    setFile(null);

    setResults(null);

    setError("");

    if (fileInputRef.current) {

      fileInputRef.current.value = "";
    }
  }


  const pct = (n) =>
    results.total_flows > 0
      ? ` · ${((n / results.total_flows) * 100).toFixed(1)}%`
      : "";

  return (

    <div className="page">

      <header className="page-head">
        <div>
          <h1>CSV batch</h1>
          <p>
            Upload a CSV with one flow per row. Every row gets a verdict
            and a confidence.
          </p>
        </div>
      </header>

      <ModelSelector
        model={model}
        setModel={(value) => {
          setModel(value);
          setResults(null);
          setError("");
        }}
        disabled={loading}
      />

      <section className="section" aria-labelledby="upload-h">

        <div className="section-title">
          <h2 id="upload-h">File</h2>
          <span className="aside">CSV only, up to 20 MB</span>
        </div>

        <button
          type="button"
          className={`drop ${dragging ? "is-over" : ""}`}
          disabled={loading}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <strong>Drop a CSV here, or choose one</strong>
          <span>
            Needs the {MODEL_FEATURES[model].length} columns of{" "}
            {MODEL_DETAILS[model].name}, named exactly.
          </span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          disabled={loading}
          onChange={(event) => {
            selectFile(event.target.files[0]);
            event.target.value = "";
          }}
        />

        {file && (
          <div className="file-line">
            <div>
              <span className="name">{file.name}</span>
              <span className="size">{(file.size / 1024).toFixed(1)} KB</span>
            </div>

            <button
              type="button"
              className="link-btn"
              onClick={removeFile}
              disabled={loading}
            >
              Remove
            </button>
          </div>
        )}

        {error && (
          <div className="notice is-error" role="alert" style={{ marginTop: "var(--s3)", marginBottom: 0 }}>
            <strong>Not processed</strong>
            <p>{error}</p>
          </div>
        )}

        <div className="btn-row" style={{ marginTop: "var(--s4)" }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleUpload}
            disabled={!file || loading}
          >
            {loading ? "Classifying…" : "Classify file"}
          </button>
        </div>

        <p className="templates" style={{ marginTop: "var(--s4)" }}>
          Need the header row?
          <button
            type="button"
            className="link-btn"
            onClick={() => downloadTemplate("model_a")}
          >
            Model A template ({MODEL_FEATURES.model_a.length} columns)
          </button>
          <button
            type="button"
            className="link-btn"
            onClick={() => downloadTemplate("model_b")}
          >
            Model B template ({MODEL_FEATURES.model_b.length} columns)
          </button>
        </p>

      </section>

      <Replay file={file} model={model} />

      {results && (

        <section className="section" aria-labelledby="results-h">

          <div className="print-only">
            <h1>DDoS Guard batch report</h1>
            <p>
              {file?.name || "CSV file"} · {MODEL_DETAILS[results.model]?.name || results.model} ·{" "}
              {new Date().toLocaleString()}
            </p>
          </div>

          <div className="section-title">
            <h2 id="results-h">Results · {MODEL_DETAILS[results.model]?.name || results.model}</h2>

            <div className="btn-row no-print">
              <button
                type="button"
                className="btn"
                onClick={() => window.print()}
              >
                Print report
              </button>

              <button
                type="button"
                className="btn"
                onClick={downloadResults}
              >
                Download results CSV
              </button>
            </div>
          </div>

          <div className="batch-summary" role="status">
            <div>
              <span className="figure">{results.total_flows.toLocaleString()}</span>
              <span className="t">flows</span>
            </div>
            <div>
              <span className="figure is-benign">{results.benign_count.toLocaleString()}</span>
              <span className="t">benign{pct(results.benign_count)}</span>
            </div>
            <div>
              <span className="figure is-attack">{results.ddos_count.toLocaleString()}</span>
              <span className="t">DDoS{pct(results.ddos_count)}</span>
            </div>
          </div>

          <div className="chart-grid" style={{ marginBottom: "var(--s5)" }}>
            {(() => {
              const { blocks, size } = byRowRange(results.results);
              const bins = byConfidence(results.results);

              return (
                <>
                  <ChartCard
                    title="Verdicts across the file"
                    sub={`Rows in blocks of ${size.toLocaleString()}`}
                    legend={VERDICT_LEGEND}
                    table={{
                      columns: ["Rows", "Benign", "DDoS"],
                      rows: blocks.map((b) => [b.range, b.benign, b.ddos])
                    }}
                  >
                    <VerdictBars data={blocks} xKey="range" />
                  </ChartCard>

                  <ChartCard
                    title="How sure the model is"
                    sub="Rows by confidence of the verdict"
                    legend={VERDICT_LEGEND}
                    table={{
                      columns: ["Confidence", "Benign", "DDoS"],
                      rows: bins.map((b) => [b.range, b.benign, b.ddos])
                    }}
                  >
                    <VerdictBars data={bins} xKey="range" interval={1} />
                  </ChartCard>
                </>
              );
            })()}
          </div>

          <ResultsTable results={results.results} />

        </section>

      )}

    </div>

  );

}


export default BatchPredict;
