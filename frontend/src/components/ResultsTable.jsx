
function ResultsTable({ results }) {
  if (!results || results.length === 0) {
    return null;
  }

  return (
    <div className="panel" style={{ marginTop: "24px" }}>
      <div className="panel-heading">
        <h2>Prediction Results</h2>
        <span>{results.length} flows</span>
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left"
        }}>
          <thead>
            <tr>
              <th style={{ padding: "12px" }}>Row</th>
              <th style={{ padding: "12px" }}>Prediction</th>
              <th style={{ padding: "12px" }}>Confidence</th>
            </tr>
          </thead>

          <tbody>
            {results.map((item, index) => {
              const isDdos =
                String(item.prediction).toLowerCase() === "ddos";

              return (
                <tr key={index}>
                  <td style={{ padding: "12px" }}>
                    {item.row ?? index + 1}
                  </td>

                  <td style={{ padding: "12px" }}>
                    <span style={{
                      color: isDdos ? "#ff5c67" : "#42d392",
                      fontWeight: "bold"
                    }}>
                      {item.prediction}
                    </span>
                  </td>

                  <td style={{ padding: "12px" }}>
                    {(Number(item.confidence) * 100).toFixed(2)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ResultsTable;
