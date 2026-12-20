
import { ShieldCheck, Clock3, Wifi, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { checkHealth } from "../utils/api";

export default function Header({ selectedModel = "model_b" }) {

  const [backendOnline, setBackendOnline] = useState(false);

  useEffect(() => {

    async function checkBackend() {
      try {
        const response = await checkHealth();
        setBackendOnline(response.status === "healthy");
      } catch {
        setBackendOnline(false);
      }
    }

    checkBackend();

    const timer = setInterval(checkBackend, 5000);

    return () => clearInterval(timer);

  }, []);

  const modelName =
    selectedModel === "model_a" ? "Model A" : "Model B";

  return (
    <header className="top-header">

      <div>
        <h1>DDoS Detection System</h1>
        <p>Network security monitoring and analysis</p>
      </div>

      <div className="header-status">

        {backendOnline ? (
          <>
            <Wifi size={18} color="#22C55E" />
            <span>Live Mode</span>
          </>
        ) : (
          <>
            <WifiOff size={18} color="#EF4444" />
            <span>Backend Offline</span>
          </>
        )}

        <span className="header-divider" />

        <ShieldCheck size={18} />

        <span>{modelName}</span>

        <Clock3 size={17} />

      </div>

    </header>
  );
}
