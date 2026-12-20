
export default function PredictionBadge({ result }) {
  const isDdos = result.toLowerCase() === "ddos";

  return (
    <span className={`prediction-badge ${isDdos ? "ddos" : "benign"}`}>
      {result}
    </span>
  );
}
