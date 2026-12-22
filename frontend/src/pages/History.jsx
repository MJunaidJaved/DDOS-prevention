import { useCallback, useEffect, useState } from "react";

import PredictionBadge from "../components/PredictionBadge";
import { MODEL_DETAILS } from "../utils/featureConfig";
import { getHistory } from "../utils/api";

const PAGE_SIZE = 50;

function csvCell(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function History() {
  const [filters, setFilters] = useState({ verdict: "", model: "", port: "" });
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState({ total: 0, items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getHistory({ ...filters, limit: PAGE_SIZE, offset });
      setData(response);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load history.");
    } finally {
      setLoading(false);
    }
  }, [filters, offset]);

  useEffect(() => {
    load();
  }, [load]);

  function change(name, value) {
    setFilters((old) => ({ ...old, [name]: value }));
    setOffset(0);
  }

  async function exportCsv() {
    setExporting(true);

    try {
      const all = await getHistory({ ...filters, limit: 10000, offset: 0 });

      const lines = [
        ["Date", "Time", "Model", "Source", "Dst port", "Flow pkts/s", "Verdict", "Confidence"]
          .map(csvCell)
          .join(","),
        ...all.items.map((item) =>
          [
            item.date,
            item.time,
            MODEL_DETAILS[item.model]?.name || item.model,
            item.source,
            item.port ?? "",
            item.packets ?? "",
            item.result,
            item.confidence
          ].map(csvCell).join(",")
        )
      ];

      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "ddos-guard-history.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  const first = data.total === 0 ? 0 : offset + 1;
  const last = Math.min(offset + PAGE_SIZE, data.total);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>History</h1>
          <p>
            Every verdict the backend has stored, including from earlier
            sessions. Filter it, page through it, or export it.
          </p>
        </div>

        <div className="btn-row">
          <button
            type="button"
            className="btn"
            onClick={exportCsv}
            disabled={exporting || data.total === 0}
          >
            {exporting ? "Preparing…" : "Export CSV"}
          </button>
        </div>
      </header>

      <div className="filters">
        <label>
          Verdict
          <select value={filters.verdict} onChange={(e) => change("verdict", e.target.value)}>
            <option value="">All</option>
            <option value="ddos">DDoS</option>
            <option value="benign">Benign</option>
          </select>
        </label>

        <label>
          Model
          <select value={filters.model} onChange={(e) => change("model", e.target.value)}>
            <option value="">Both</option>
            {Object.entries(MODEL_DETAILS).map(([key, details]) => (
              <option key={key} value={key}>{details.name}</option>
            ))}
          </select>
        </label>

        <label>
          Destination port
          <input
            type="number"
            min="0"
            max="65535"
            inputMode="numeric"
            placeholder="Any"
            value={filters.port}
            onChange={(e) => change("port", e.target.value)}
          />
        </label>
      </div>

      {error && (
        <div className="notice is-error" role="alert">
          <strong>Couldn&rsquo;t load history</strong>
          <p>{error}</p>
        </div>
      )}

      {!error && !loading && data.total === 0 && (
        <div className="empty">
          <strong>Nothing matches</strong>
          Clear a filter, or classify some flows first.
        </div>
      )}

      {data.items.length > 0 && (
        <>
          <div className="table-scroll" style={{ maxHeight: "none" }} aria-busy={loading}>
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Model</th>
                  <th>Source</th>
                  <th className="num">Dst port</th>
                  <th className="num">Pkts/s</th>
                  <th>Verdict</th>
                  <th className="num">Confidence</th>
                </tr>
              </thead>

              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id} className={item.result === "DDoS" ? "is-attack-row" : ""}>
                    <td className="mono">{item.date} {item.time}</td>
                    <td>{MODEL_DETAILS[item.model]?.name || item.model}</td>
                    <td>{item.source === "batch" ? "CSV batch" : "One flow"}</td>
                    <td className="num">{item.port ?? "–"}</td>
                    <td className="num">
                      {item.packets == null
                        ? "–"
                        : Number(item.packets).toLocaleString(undefined, { maximumFractionDigits: 1 })}
                    </td>
                    <td><PredictionBadge result={item.result} /></td>
                    <td className="num">{(item.confidence * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pager">
            <span>
              {first.toLocaleString()}–{last.toLocaleString()} of {data.total.toLocaleString()}
            </span>

            <div className="btn-row">
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
                disabled={offset === 0 || loading}
              >
                Newer
              </button>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => setOffset(offset + PAGE_SIZE)}
                disabled={offset + PAGE_SIZE >= data.total || loading}
              >
                Older
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
