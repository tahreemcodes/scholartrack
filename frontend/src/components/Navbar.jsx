import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../theme";

export default function Navbar() {
  const { token, username, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span className="brand-cup" aria-hidden="true">☕</span>
        <span>
          ScholarTrack
          <small>the reading room</small>
        </span>
      </div>
      <div className="nav-right">
        <button
          className="theme-toggle"
          onClick={toggle}
          aria-label={theme === "night" ? "Switch to day café" : "Switch to night café"}
          title={theme === "night" ? "Switch to day café" : "Switch to night café"}
        >
          {theme === "night" ? "☀️ day" : "🌙 night"}
        </button>
        {token && (
          <button
            className="nav-toggle"
            aria-label="Toggle menu"
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
        )}
      </div>
      {token && (
        <>
          <div className={`nav-links ${open ? "open" : ""}`} onClick={() => setOpen(false)}>
            <NavLink to="/dashboard">📖 Desk</NavLink>
            <NavLink to="/scholarships">📚 Shelf</NavLink>
            <NavLink to="/documents">🗂️ Drawer</NavLink>
            <NavLink to="/calendar">🗓️ Calendar</NavLink>
            <span className="nav-user">reader: {username}</span>
            <button className="btn btn-outline btn-sm" onClick={handleLogout}>
              Leave
            </button>
          </div>
        </>
      )}
    </nav>
  );
}
