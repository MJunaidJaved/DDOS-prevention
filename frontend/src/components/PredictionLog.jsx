
import PredictionBadge from "./PredictionBadge";

export default function PredictionLog({ predictions }) {
  return (
    <div className="panel log-panel">
      <div className="panel-heading">
        <div>
          <h3>Recent Predictions</h3>
          <p>Latest demonstration results</p>
        </div>
        <span className="chart-label">LATEST 5</span>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>TIME</th>
              <th>PORT</th>
              <th>PACKETS/S</th>
              <th>RESULT</th>
              <th>CONFIDENCE</th>
            </tr>
          </thead>

          <tbody>
            {predictions.map((item) => (
              <tr
                key={item.id}
                className={item.result === "DDoS" ? "attack-row" : ""}
              >
                <td>{item.time}</td>
                <td>{item.port}</td>
                <td>{item.packets.toLocaleString()}</td>
                <td><PredictionBadge result={item.result} /></td>
                <td>{item.confidence}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
