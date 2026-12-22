import { useEffect, useRef, useState } from "react";

import PredictionBadge from "./PredictionBadge";
import { predictFlow } from "../utils/api";
import { MODEL_FEATURES } from "../utils/featureConfig";

const MAX_ROWS = 2000;

// Minimal CSV line parser that understands quoted fields.
function parseLine(line) {
  const cells = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      cells.push(cell);
      cell = "";
    } else {
      cell += char;
    }
  }

  cells.push(cell);
  return cells;
}

function parseRows(text, model) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");

  if (lines.length < 2) throw new Error("The file has no data rows.");

  const header = parseLine(lines[0]).map((name) => name.trim());
  const required = MODEL_FEATURES[model];
  const missing = required.filter((name) => !header.includes(name));

  if (missing.length > 0) {
    throw new Error("Missing CSV columns: " + missing.join(", "));
  }

  return lines.slice(1, MAX_ROWS + 1).map((line, index) => {
    const cells = parseLine(line);
    const row = {};

    required.forEach((name) => {
      const value = Number(cells[header.indexOf(name)]);

      if (!Number.isFinite(value)) {
        throw new Error(`Row ${index + 1}: "${name}" is not a number.`);
      }

      row[name] = value;
    });

    return row;
  });
}

export default function Replay({ file, model }) {
  const [rate, setRate] = useState(5);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [tally, setTally] = useState({ benign: 0, ddos: 0 });
  const [last, setLast] = useState(null);
  const [error, setError] = useState("");
  const stopRef = useRef(false);

  // Leaving the page must not keep sending rows in the background.
  useEffect(() => () => { stopRef.current = true; }, []);

  async function start() {
    stopRef.current = false;
    setError("");
    setTally({ benign: 0, ddos: 0 });
    setLast(null);
    setRunning(true);

    try {
      const rows = parseRows(await file.text(), model);

      setProgress({ done: 0, total: rows.length });

      for (let index = 0; index < rows.length; index += 1) {
        if (stopRef.current) break;

        const response = await predictFlow(rows[index], model);
        const isDdos = String(response.prediction).toLowerCase() === "ddos";

        setTally((old) => ({
          benign: old.benign + (isDdos ? 0 : 1),
          ddos: old.ddos + (isDdos ? 1 : 0)
        }));
        setLast(response);
        setProgress({ done: index + 1, total: rows.length });

        await new Promise((resolve) => setTimeout(resolve, 1000 / rate));
      }
    } catch (err) {
      setError(err.message || "Replay stopped.");
    } finally {
      setRunning(false);
    }
  }

  const percent =
    progress.total > 0 ? (progress.done / progress.total) * 100 : 0;

  return (
    <section className="section no-print" aria-labelledby="replay-h">
      <div className="section-title">
        <h2 id="replay-h">Replay</h2>
        <span className="aside">First {MAX_ROWS.toLocaleString()} rows at most</span>
      </div>

      <p style={{ color: "var(--ink-2)", maxWidth: "62ch" }}>
        Sends the file one row at a time, as if flows were arriving. Each
        verdict is stored like any other, so the Verdicts page moves while
        this runs. It is a replay of the file, not live traffic.
      </p>

      <div className="btn-row" style={{ marginTop: "var(--s3)", alignItems: "center" }}>
        {!running ? (
          <button type="button" className="btn" onClick={start} disabled={!file}>
            Start replay
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => { stopRef.current = true; }}>
            Stop
          </button>
        )}

        <label className="rule-form" style={{ marginTop: 0 }}>
          Speed
          <select
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            disabled={running}
            style={{ minHeight: 40, padding: "0 var(--s2)", background: "var(--surface)", border: "1px solid var(--rule)", borderRadius: "var(--radius)" }}
          >
            <option value={2}>2 rows / second</option>
            <option value={5}>5 rows / second</option>
            <option value={10}>10 rows / second</option>
          </select>
        </label>
      </div>

      {!file && <p className="chart-note">Choose a file above first.</p>}

      {error && (
        <div className="notice is-error" role="alert" style={{ marginTop: "var(--s3)", marginBottom: 0 }}>
          <strong>Replay stopped</strong>
          <p>{error}</p>
        </div>
      )}

      {progress.total > 0 && (
        <div role="status" style={{ marginTop: "var(--s4)" }}>
          <div className="batch-summary" style={{ marginBottom: "var(--s2)" }}>
            <div>
              <span className="figure">{progress.done.toLocaleString()}</span>
              <span className="t">of {progress.total.toLocaleString()} rows</span>
            </div>
            <div>
              <span className="figure is-benign">{tally.benign.toLocaleString()}</span>
              <span className="t">benign</span>
            </div>
            <div>
              <span className="figure is-attack">{tally.ddos.toLocaleString()}</span>
              <span className="t">DDoS</span>
            </div>
            {last && (
              <div>
                <PredictionBadge result={last.prediction} />
                <span className="t mono">{(last.confidence * 100).toFixed(1)}%</span>
                <span className="t">latest</span>
              </div>
            )}
          </div>

          <div className="meter" aria-hidden="true" style={{ color: "var(--ink)", background: "var(--wash)" }}>
            <span style={{ width: `${percent}%` }} />
          </div>
        </div>
      )}
    </section>
  );
}
