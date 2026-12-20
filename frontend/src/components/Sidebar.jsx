
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Activity,
  Upload,
  BrainCircuit,
  ShieldAlert,
  Menu,
  X
} from "lucide-react";
import { useState } from "react";

const links = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Single Prediction", path: "/predict", icon: Activity },
  { name: "Batch Prediction", path: "/batch", icon: Upload },
  { name: "Model Information", path: "/model-info", icon: BrainCircuit }
];

export default function Sidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className="mobile-menu" onClick={() => setOpen(!open)}>
        {open ? <X /> : <Menu />}
      </button>

      {open && (
        <div className="sidebar-overlay" onClick={() => setOpen(false)} />
      )}

      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <ShieldAlert size={25} />
          </div>
          <div>
            <h2>DDoS Guard</h2>
            <span>Detection System</span>
          </div>
        </div>

        <p className="nav-heading">MAIN MENU</p>

        <nav>
          {links.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/"}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setOpen(false)}
            >
              <Icon size={19} />
              <span>{name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="security-indicator">
            <span className="online-dot" />
            <div>
              <strong>Security Active</strong>
              <small>Monitoring interface</small>
            </div>
          </div>
          <p>DDOS Detection v1.0</p>
        </div>
      </aside>
    </>
  );
}
