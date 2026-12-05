import { useEffect, useRef, useState } from "react";
import { apiRequest, DOC_STATUS, DOC_TYPES } from "../api";
import Window from "../components/Window";
import { ErrorBox, Loading, StatusBadge } from "../components/Feedback";

const EMPTY = { title: "", doc_type: "cv", status: "need" };
const MAX_MB = 5;
const ALLOWED = [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"];

export default function Documents() {
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInput = useRef(null);

  async function load() {
    setError("");
    try {
      setDocs(await apiRequest("/documents/"));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setForm(EMPTY);
    setFile(null);
    setEditingId(null);
    setErrors({});
    setFormError("");
    if (fileInput.current) fileInput.current.value = "";
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required.";
    if (file) {
      const name = file.name.toLowerCase();
      if (!ALLOWED.some((ext) => name.endsWith(ext))) e.file = "Allowed: PDF, DOC, DOCX, JPG, PNG.";
      else if (file.size > MAX_MB * 1024 * 1024) e.file = `File must be under ${MAX_MB} MB.`;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    // multipart/form-data so the file can be sent
    const data = new FormData();
    data.append("title", form.title.trim());
    data.append("doc_type", form.doc_type);
    // Uploading a file means you have the document
    data.append("status", file ? "have" : form.status);
    if (file) data.append("file", file);

    setSaving(true);
    try {
      const saved = await apiRequest(editingId ? `/documents/${editingId}/` : "/documents/", {
        method: editingId ? "PATCH" : "POST",
        body: data,
        isForm: true,
      });
      setDocs(editingId ? docs.map((d) => (d.id === saved.id ? saved : d)) : [...docs, saved]);
      resetForm();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(doc) {
    setEditingId(doc.id);
    setForm({ title: doc.title, doc_type: doc.doc_type, status: doc.status });
    setFile(null);
    setErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(doc) {
    if (!window.confirm(`Delete "${doc.title}"?`)) return;
    try {
      await apiRequest(`/documents/${doc.id}/`, { method: "DELETE" });
      setDocs(docs.filter((d) => d.id !== doc.id));
      if (editingId === doc.id) resetForm();
    } catch (err) {
      setError(err.message);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">what you have, what you still need</p>
          <h1>The Drawer</h1>
        </div>
      </div>

      <Window title={editingId ? "edit_document.txt" : "file_a_document.txt"} icon="📎" tone="burgundy">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <ErrorBox message={formError} />
        <div className="form-row">
          <label>
            Title *
            <input value={form.title} onChange={set("title")} placeholder="e.g. BS Transcript" />
            {errors.title && <span className="field-error">{errors.title}</span>}
          </label>
          <label>
            Type
            <select value={form.doc_type} onChange={set("doc_type")}>
              {Object.entries(DOC_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>
            Status
            <select value={form.status} onChange={set("status")} disabled={Boolean(file)}>
              {Object.entries(DOC_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            File (optional, max {MAX_MB} MB)
            <input
              ref={fileInput}
              type="file"
              accept={ALLOWED.join(",")}
              onChange={(e) => setFile(e.target.files[0] || null)}
            />
            {errors.file && <span className="field-error">{errors.file}</span>}
          </label>
        </div>
        <div className="card-actions">
          {editingId && <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>}
          <button className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update" : "Add document"}
          </button>
        </div>
      </form>
      </Window>

      <ErrorBox message={error} onRetry={load} />
      {!docs && !error && <Loading />}
      {docs && docs.length === 0 && <div className="window empty"><p className="big-emoji" aria-hidden="true">🗂️</p><p>The drawer is empty. No documents yet.</p></div>}

      {docs && docs.length > 0 && (
        <Window title="card_catalog.db" icon="🗃️" tone="ink" className="table-window">
          <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Title</th><th>Type</th><th>Status</th><th>File</th><th></th></tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id}>
                  <td data-label="Title">{d.title}</td>
                  <td data-label="Type">{DOC_TYPES[d.doc_type]}</td>
                  <td data-label="Status"><StatusBadge status={d.status} label={DOC_STATUS[d.status]} /></td>
                  <td data-label="File">
                    {d.file ? <a href={d.file} target="_blank" rel="noreferrer">View ↗</a> : <span className="muted">—</span>}
                  </td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => startEdit(d)}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => handleDelete(d)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </Window>
      )}
    </div>
  );
}
