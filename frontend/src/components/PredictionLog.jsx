import PredictionBadge from "./PredictionBadge";

export default function PredictionLog({ predictions }) {
  if (predictions.length === 0) return null;

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Model</th>
            <th className="num">Dst port</th>
            <th className="num">Pkts/s</th>
            <th>Verdict</th>
            <th className="num">Confidence</th>
          </tr>
        </thead>

        <tbody>
          {predictions.map((item) => (
            <tr
              key={item.id}
              className={item.result === "DDoS" ? "is-attack-row" : ""}
            >
              <td className="mono">{item.time}</td>
              <td>{item.model}</td>
              <td className="num">{item.port ?? "–"}</td>
              <td className="num">
                {item.packets == null
                  ? "–"
                  : Number(item.packets).toLocaleString(undefined, {
                      maximumFractionDigits: 1
                    })}
              </td>
              <td><PredictionBadge result={item.result} /></td>
              <td className="num">{item.confidence.toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
