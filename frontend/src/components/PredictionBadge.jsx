export default function PredictionBadge({ result }) {
  const isDdos = String(result).toLowerCase() === "ddos";

  return (
    <span className={`verdict ${isDdos ? "ddos" : "benign"}`}>
      {isDdos ? "DDoS" : "Benign"}
    </span>
  );
}
