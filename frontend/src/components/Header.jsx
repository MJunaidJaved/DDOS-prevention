
import { ShieldCheck, Clock3 } from "lucide-react";

export default function Header() {
  return (
    <header className="top-header">
      <div>
        <h1>DDoS Detection System</h1>
        <p>Network security monitoring and analysis</p>
      </div>

      <div className="header-status">
        <span className="online-dot" />
        <span>Demo Mode</span>
        <span className="header-divider" />
        <ShieldCheck size={18} />
        <span>Model B</span>
        <Clock3 size={17} />
      </div>
    </header>
  );
}
