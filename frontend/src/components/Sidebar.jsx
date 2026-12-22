import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";

import { checkHealth } from "../utils/api";

const links = [
  { name: "Verdicts", path: "/" },
  { name: "One flow", path: "/predict" },
  { name: "CSV batch", path: "/batch" },
  { name: "History", path: "/history" },
  { name: "Models", path: "/model-info" }
];

const LINK_TEXT = {
  checking: "Checking backend",
  online: "Backend connected",
  offline: "Backend unreachable"
};

function useBackendLink() {
  const [state, setState] = useState("checking");

  useEffect(() => {
    let alive = true;

    async function ping() {
      try {
        const health = await checkHealth();
        if (alive) setState(health.status === "healthy" ? "online" : "offline");
      } catch {
        if (alive) setState("offline");
      }
    }

    ping();
    const timer = setInterval(ping, 15000);

    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  return state;
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const link = useBackendLink();

  useEffect(() => {
    if (!open) return undefined;

    function onKey(event) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className="menu-bar">
        <span className="wordmark">DDoS Guard</span>

        <button
          type="button"
          className="btn"
          aria-expanded={open}
          aria-controls="site-rail"
          onClick={() => setOpen(!open)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>

      {open && (
        <button
          type="button"
          className="scrim"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        id="site-rail"
        className={`rail ${open ? "is-open" : ""}`}
      >
        <div className="wordmark">
          DDoS Guard
          <small>Flow classifier</small>
        </div>

        <nav aria-label="Main">
          {links.map(({ name, path }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setOpen(false)}
            >
              {name}
            </NavLink>
          ))}
        </nav>

        <div className="rail-foot">
          <div className="link-state" data-state={link} role="status">
            <span className="mark" aria-hidden="true" />
            <span>{LINK_TEXT[link]}</span>
          </div>
          {link === "offline" && (
            <p className="hint">Expected at 127.0.0.1:8000</p>
          )}
        </div>
      </aside>
    </>
  );
}
