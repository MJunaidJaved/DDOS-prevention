import PredictionBadge from "./PredictionBadge";

const VISIBLE_ROWS = 500;

function ResultsTable({ results }) {
  if (!results || results.length === 0) {
    return null;
  }

  const shown = results.slice(0, VISIBLE_ROWS);

  return (
    <>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th className="num">Row</th>
              <th>Verdict</th>
              <th className="num">Confidence</th>
            </tr>
          </thead>

          <tbody>
            {shown.map((item, index) => {
              const isDdos =
                String(item.prediction).toLowerCase() === "ddos";

              return (
                <tr
                  key={item.row ?? index}
                  className={isDdos ? "is-attack-row" : ""}
                >
                  <td className="num">{item.row ?? index + 1}</td>
                  <td><PredictionBadge result={item.prediction} /></td>
                  <td className="num">
                    {(Number(item.confidence) * 100).toFixed(2)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {results.length > VISIBLE_ROWS && (
        <p className="aside" style={{ marginTop: "var(--s2)", color: "var(--ink-3)" }}>
          Showing the first {VISIBLE_ROWS.toLocaleString()} of{" "}
          {results.length.toLocaleString()} rows. The CSV download has all of them.
        </p>
      )}
    </>
  );
}

export default ResultsTable;
