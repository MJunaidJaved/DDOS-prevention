
import { useRef, useState } from "react";

import {
  Upload,
  FileSpreadsheet,
  X,
  Play,
  AlertCircle,
  CheckCircle,
  Download
} from "lucide-react";

import { predictBatch } from "../utils/api";
import { MODEL_FEATURES } from "../utils/featureConfig";

import ModelSelector from "../components/ModelSelector";
import ResultsTable from "../components/ResultsTable";


function BatchPredict() {

  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);

  const [model, setModel] = useState("model_b");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [results, setResults] = useState(null);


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


  return (

    <div className="page-content">

      {/* Page heading */}

      <div className="welcome-section">

        <div>

          <h1>Batch Prediction</h1>

          <p>
            Upload network traffic data and detect DDoS attacks.
          </p>

        </div>

      </div>


      {/* Model selector */}

      <ModelSelector

        model={model}

        setModel={(value) => {

          setModel(value);

          setResults(null);

          setError("");

        }}

        disabled={loading}

      />


      {/* Upload section */}

      <div className="panel upload-panel">

        <div className="panel-heading">

          <h2>Upload CSV File</h2>

        </div>


        <div

          className="upload-area"

          onDragOver={(event) => event.preventDefault()}

          onDrop={handleDrop}

          onClick={() => fileInputRef.current?.click()}

          style={{ cursor: "pointer" }}

        >

          <Upload size={35} />

          <h3>Drag and drop your CSV file here</h3>

          <p>Or click to browse files</p>

          <small>CSV files only - Maximum 20 MB</small>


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

        </div>


        {/* Selected file */}

        {file && (

          <div className="selected-file">

            <FileSpreadsheet size={22} />

            <div className="file-details">

              <strong>{file.name}</strong>

              <small>

                {(file.size / 1024).toFixed(2)} KB

              </small>

            </div>

            <button

              type="button"

              className="remove-file"

              onClick={removeFile}

              disabled={loading}

            >

              <X size={18} />

            </button>

          </div>

        )}


        {/* Error message */}

        {error && (

          <div className="batch-error">

            <AlertCircle size={18} />

            {error}

          </div>

        )}


        {/* Upload button */}

        <div className="upload-actions">

          <button

            type="button"

            className="predict-button"

            onClick={handleUpload}

            disabled={!file || loading}

          >

            <Play size={17} />

            {loading

              ? "Processing..."

              : "Start Prediction"}

          </button>

        </div>

      </div>


      {/* CSV templates */}

      <div

        className="panel"

        style={{ marginTop: "20px" }}

      >

        <div className="panel-heading">

          <h2>CSV Templates</h2>

        </div>

        <p>

          Download the correct CSV template for your selected model.

          Your CSV must contain all required feature columns.

        </p>


        <button

          type="button"

          className="sample-button"

          onClick={() => downloadTemplate("model_a")}

        >

          <Download size={16} />

          Model A Template (27 Features)

        </button>


        <button

          type="button"

          className="sample-button"

          onClick={() => downloadTemplate("model_b")}

          style={{ marginLeft: "10px" }}

        >

          <Download size={16} />

          Model B Template (21 Features)

        </button>

      </div>


      {/* Prediction results */}

      {results && (

        <>

          <div

            className="panel batch-results"

            style={{ marginTop: "24px" }}

          >

            <div className="panel-heading">

              <h2>

                <CheckCircle size={20} />

                Batch Prediction Summary

              </h2>


              <button

                type="button"

                className="sample-button"

                onClick={downloadResults}

              >

                <Download size={16} />

                Download CSV Results

              </button>

            </div>


            {/* Summary cards */}

            <div

              style={{

                display: "grid",

                gridTemplateColumns:

                  "repeat(auto-fit, minmax(150px, 1fr))",

                gap: "16px"

              }}

            >

              <div className="panel">

                <h3>Total Flows</h3>

                <h2>{results.total_flows}</h2>

              </div>


              <div className="panel">

                <h3>Benign Flows</h3>

                <h2 style={{ color: "#42d392" }}>

                  {results.benign_count}

                </h2>

              </div>


              <div className="panel">

                <h3>DDoS Flows</h3>

                <h2 style={{ color: "#ff5c67" }}>

                  {results.ddos_count}

                </h2>

              </div>

            </div>


            <p>

              Model used: <strong>{results.model}</strong>

            </p>

          </div>


          {/* Detailed results table */}

          <ResultsTable

            results={results.results}

          />

        </>

      )}

    </div>

  );

}


export default BatchPredict;
