import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, STATUS_LABELS } from "../api";
import Window from "../components/Window";
import { ErrorBox, Loading, StatusBadge } from "../components/Feedback";
import NotFound from "./NotFound";

export default function ScholarshipDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [scholarship, setScholarship] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [newItem, setNewItem] = useState({ label: "", document: "", due_date: "" });
  const [itemError, setItemError] = useState("");

  async function load() {
    setError("");
    try {
      const [s, c, d] = await Promise.all([
        apiRequest(`/scholarships/${id}/`),
        apiRequest(`/scholarships/${id}/checklist/`),
        apiRequest("/documents/"),
      ]);
      setScholarship(s);
      setChecklist(c);
      setDocuments(d);
    } catch (err) {
      if (err.status === 404) setNotFound(true);
      else setError(err.message);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function addItem(e) {
    e.preventDefault();
    setItemError("");
    if (!newItem.label.trim()) {
      setItemError("Write what needs to be done.");
      return;
    }
    try {
      const created = await apiRequest(`/scholarships/${id}/checklist/`, {
        method: "POST",
        body: {
          label: newItem.label.trim(),
          document: newItem.document || null,
          due_date: newItem.due_date || null,
        },
      });
      setChecklist([...checklist, created]);
      setNewItem({ label: "", document: "", due_date: "" });
    } catch (err) {
      setItemError(err.message);
    }
  }

  async function toggleItem(item) {
    try {
      const updated = await apiRequest(`/checklist/${item.id}/`, {
        method: "PATCH",
        body: { done: !item.done },
      });
      setChecklist(checklist.map((c) => (c.id === item.id ? updated : c)));
    } catch (err) {
      setItemError(err.message);
    }
  }

  async function deleteItem(itemId) {
    try {
      await apiRequest(`/checklist/${itemId}/`, { method: "DELETE" });
      setChecklist(checklist.filter((c) => c.id !== itemId));
    } catch (err) {
      setItemError(err.message);
    }
  }

  async function deleteScholarship() {
    if (!window.confirm(`Delete "${scholarship.name}"?`)) return;
    try {
      await apiRequest(`/scholarships/${id}/`, { method: "DELETE" });
      navigate("/scholarships");
    } catch (err) {
      setError(err.message);
    }
  }

  if (notFound) return <NotFound />;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!scholarship) return <Loading />;

  const done = checklist.filter((c) => c.done).length;

  return (
    <div>
      <Link to="/scholarships" className="back-link">← back to the shelf</Link>
      <div className="page-header">
        <h1>{scholarship.name}</h1>
        <div className="card-actions">
          <Link className="btn btn-outline" to={`/scholarships/${id}/edit`}>Edit</Link>
          <button className="btn btn-danger" onClick={deleteScholarship}>Delete</button>
        </div>
      </div>

      <div className="two-col">
        <Window title="catalog_card.txt" icon="🏷️" tone="ink">
          <dl className="details">
            <dt>Status</dt>
            <dd><StatusBadge status={scholarship.status} label={STATUS_LABELS[scholarship.status]} /></dd>
            <dt>Provider</dt><dd>{scholarship.provider || "—"}</dd>
            <dt>Country</dt><dd>{scholarship.country || "—"}</dd>
            <dt>Deadline</dt>
            <dd>
              {scholarship.deadline}{" "}
              <span className={scholarship.days_left <= 7 ? "urgent" : "muted"}>
                ({scholarship.days_left < 0 ? "passed" : `${scholarship.days_left} days left`})
              </span>
            </dd>
            <dt>Link</dt>
            <dd>
              {scholarship.link
                ? <a href={scholarship.link} target="_blank" rel="noreferrer">Open website ↗</a>
                : "—"}
            </dd>
          </dl>
          {scholarship.notes && (<><h3>Margin notes</h3><p className="notes">{scholarship.notes}</p></>)}
        </Window>

        <Window title={`checklist.txt  ${done}/${checklist.length}`} icon="✅" tone="sage">
          {checklist.length > 0 && (
            <div className="progress">
              <div style={{ width: `${(done / checklist.length) * 100}%` }} />
            </div>
          )}
          <ul className="checklist">
            {checklist.map((item) => (
              <li key={item.id} className={item.done ? "done" : ""}>
                <label>
                  <input type="checkbox" checked={item.done} onChange={() => toggleItem(item)} />
                  <span>
                    {item.label}
                    {item.document_title && <small className="muted"> · 📄 {item.document_title}</small>}
                    {item.due_date && <small className="muted"> · due {item.due_date}</small>}
                  </span>
                </label>
                <button className="icon-btn" aria-label="Delete task" onClick={() => deleteItem(item.id)}>✕</button>
              </li>
            ))}
          </ul>

          <form className="add-item" onSubmit={addItem} noValidate>
            <input
              placeholder="New task, e.g. Get LOR from supervisor"
              value={newItem.label}
              onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
            />
            <div className="form-row">
              <select
                value={newItem.document}
                onChange={(e) => setNewItem({ ...newItem, document: e.target.value })}
              >
                <option value="">Link a document (optional)</option>
                {documents.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
              <input
                type="date"
                value={newItem.due_date}
                onChange={(e) => setNewItem({ ...newItem, due_date: e.target.value })}
              />
            </div>
            {itemError && <span className="field-error">{itemError}</span>}
            <button className="btn btn-primary btn-sm">+ Add task</button>
          </form>
        </Window>
      </div>
    </div>
  );
}
