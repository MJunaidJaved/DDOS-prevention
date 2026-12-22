// A titled chart with an optional legend, a note, and a "show as table"
// fallback so the numbers are readable without the plot.

export default function ChartCard({
  title,
  sub,
  legend,
  note,
  tall = false,
  wide = false,
  empty,
  table,
  children
}) {
  return (
    <figure className={`chart-card ${wide ? "wide" : ""}`} style={{ margin: 0 }}>
      <figcaption>
        <h3>{title}</h3>
        {sub && <p className="sub">{sub}</p>}
      </figcaption>

      <div className={`chart-body ${tall ? "tall" : ""}`}>
        {empty ? <div className="chart-empty">{empty}</div> : children}
      </div>

      {legend && !empty && (
        <div className="legend" aria-hidden="true">
          {legend.map((item) => (
            <span key={item.label} style={{ "--swatch": item.color }}>
              {item.label}
            </span>
          ))}
        </div>
      )}

      {note && <p className="chart-note">{note}</p>}

      {table && !empty && (
        <details className="data-table">
          <summary>Show as table</summary>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {table.columns.map((column) => (
                    <th key={column} className={column === table.columns[0] ? "" : "num"}>
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {table.rows.map((row, index) => (
                  <tr key={index}>
                    {row.map((cell, cellIndex) => (
                      <td key={cellIndex} className={cellIndex === 0 ? "" : "num"}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </figure>
  );
}
