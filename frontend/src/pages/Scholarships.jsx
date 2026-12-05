import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest, STATUS_LABELS } from "../api";
import { ErrorBox, Loading, StatusBadge } from "../components/Feedback";

export default function Scholarships() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    setError("");
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    try {
      setItems(await apiRequest(`/scholarships/?${params}`));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250); // small debounce while typing
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete "${name}"? This also removes its checklist.`)) return;
    try {
      await apiRequest(`/scholarships/${id}/`, { method: "DELETE" });
      setItems(items.filter((s) => s.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">your reading list</p>
          <h1>The Shelf</h1>
        </div>
        <Link className="btn btn-primary" to="/scholarships/new">+ Add scholarship</Link>
      </div>

      <div className="filters">
        <input
          placeholder="Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      <ErrorBox message={error} onRetry={load} />
      {!items && !error && <Loading />}

      {items && items.length === 0 && (
        <div className="window empty">
          <p className="big-emoji" aria-hidden="true">📚</p>
          <p>The shelf is empty. No scholarships found.</p>
          <Link className="btn btn-primary" to="/scholarships/new">Add your first one</Link>
        </div>
      )}

      <div className="card-grid">
        {items?.map((s) => (
          <div className={`book-card spine-${s.status}`} key={s.id}>
            <div className="row-between">
              <StatusBadge status={s.status} label={STATUS_LABELS[s.status]} />
              <span className={s.days_left >= 0 && s.days_left <= 7 ? "urgent" : "muted"}>
                {s.days_left < 0 ? "Deadline passed" : `${s.days_left} days left`}
              </span>
            </div>
            <h3><Link to={`/scholarships/${s.id}`}>{s.name}</Link></h3>
            <p className="muted">
              {[s.provider, s.country].filter(Boolean).join(" · ") || "—"}
            </p>
            <p className="due-line">📅 Due <strong>{s.deadline}</strong></p>
            {s.checklist_total > 0 && (
              <>
                <div className="progress" title={`${s.checklist_done}/${s.checklist_total} done`}>
                  <div style={{ width: `${(s.checklist_done / s.checklist_total) * 100}%` }} />
                </div>
                <small className="muted">{s.checklist_done}/{s.checklist_total} tasks done</small>
              </>
            )}
            <div className="card-actions">
              <Link className="btn btn-sm btn-outline" to={`/scholarships/${s.id}/edit`}>Edit</Link>
              <button className="btn btn-sm btn-danger" onClick={() => handleDelete(s.id, s.name)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
