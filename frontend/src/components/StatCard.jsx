
import { ArrowUpRight } from "lucide-react";

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color
}) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon">
          <Icon size={21} />
        </div>
      </div>

      <h2>{value}</h2>

      <div className="stat-bottom">
        <ArrowUpRight size={15} />
        <span>{subtitle}</span>
      </div>
    </div>
  );
}
