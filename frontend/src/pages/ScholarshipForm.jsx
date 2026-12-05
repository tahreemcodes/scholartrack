import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, DOC_TYPES, STATUS_LABELS } from "../api";
import { ErrorBox, Loading } from "../components/Feedback";
import Window from "../components/Window";

const EMPTY = {
  name: "", provider: "", country: "", link: "", deadline: "", status: "interested", notes: "",
};

// Builds the notes text from what the AI found
function notesFromAI(r) {
  return [
    r.summary && `Summary: ${r.summary}`,
    r.eligibility && `Who can apply: ${r.eligibility}`,
    r.funding && `Funding: ${r.funding}`,
  ].filter(Boolean).join("\n\n");
}

// Used for both "add" (/scholarships/new) and "edit" (/scholarships/:id/edit)
export default function ScholarshipForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(isEdit);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // AI link reader state
  const [aiUrl, setAiUrl] = useState("");
  const [aiText, setAiText] = useState("");
  const [pasteMode, setPasteMode] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiNote, setAiNote] = useState("");
  const [suggestedDocs, setSuggestedDocs] = useState([]); // [{label, doc_type, keep}]

  useEffect(() => {
    if (!isEdit) return;
    apiRequest(`/scholarships/${id}/`)
      .then((data) => setForm({ ...EMPTY, ...data }))
      .catch((err) => setServerError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function readLink(e) {
    e.preventDefault();
    setAiError("");
    setAiNote("");
    if (!pasteMode && !/^https?:\/\/.+\..+/.test(aiUrl.trim())) {
      setAiError("Paste a full link starting with http:// or https://");
      return;
    }
    if (pasteMode && aiText.trim().length < 100) {
      setAiError("Paste more of the page text (at least a paragraph).");
      return;
    }
    setAiBusy(true);
    try {
      const r = await apiRequest("/ai/read-link/", {
        method: "POST",
        body: { url: aiUrl.trim(), text: pasteMode ? aiText : "" },
      });
      setForm((f) => ({
        ...f,
        name: r.name || f.name,
        provider: r.provider || f.provider,
        country: r.country || f.country,
        link: r.link || f.link,
        deadline: r.deadline && !r.deadline_passed ? r.deadline : f.deadline,
        notes: notesFromAI(r) || f.notes,
      }));
      setSuggestedDocs(r.required_documents.map((d) => ({ ...d, keep: true })));
      const notes = [];
      if (!r.deadline) notes.push("No exact deadline found on the page, so please add it yourself.");
      if (r.deadline_passed) notes.push(`The page shows a past deadline (${r.deadline}), so set the next round's date.`);
      notes.push("AI can misread pages. Check everything against the official website before saving.");
      setAiNote(notes.join(" "));
      setErrors({});
    } catch (err) {
      setAiError(err.message);
      // If the site couldn't be read, offer the paste option
      if (err.status === 422) setPasteMode(true);
    } finally {
      setAiBusy(false);
    }
  }

  function validate() {
    const e = {};
    if (form.name.trim().length < 3) e.name = "Name must be at least 3 characters.";
    if (!form.deadline) e.deadline = "Deadline is required.";
    else if (!isEdit && form.deadline < new Date().toISOString().slice(0, 10))
      e.deadline = "Deadline cannot be in the past.";
    if (form.link && !/^https?:\/\/.+\..+/.test(form.link))
      e.link = "Enter a full URL starting with http:// or https://";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // After saving a new scholarship, turn the AI's document list into checklist tasks,
  // linked to documents already in the Drawer when the type matches.
  async function createChecklist(scholarshipId) {
    const keep = suggestedDocs.filter((d) => d.keep);
    if (keep.length === 0) return;
    let myDocs = [];
    try {
      myDocs = await apiRequest("/documents/");
    } catch {
      // not critical; tasks are created without links
    }
    for (const d of keep) {
      const match = d.doc_type !== "other" && myDocs.find((m) => m.doc_type === d.doc_type);
      await apiRequest(`/scholarships/${scholarshipId}/checklist/`, {
        method: "POST",
        body: { label: d.label, document: match ? match.id : null },
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const saved = await apiRequest(isEdit ? `/scholarships/${id}/` : "/scholarships/", {
        method: isEdit ? "PUT" : "POST",
        body: form,
      });
      if (!isEdit) await createChecklist(saved.id);
      navigate(`/scholarships/${saved.id}`);
    } catch (err) {
      // Show field errors from Django next to the inputs
      if (err.data && typeof err.data === "object" && !err.data.detail) {
        const fieldErrors = {};
        for (const [k, v] of Object.entries(err.data)) fieldErrors[k] = [].concat(v).join(" ");
        setErrors(fieldErrors);
      }
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  if (loading) return <Loading />;

  return (
    <div className="narrow">
      <p className="eyebrow">{isEdit ? "updating a catalog card" : "a new book for the shelf"}</p>
      <h1>{isEdit ? "Edit scholarship" : "Add scholarship"}</h1>

      {!isEdit && (
        <Window title="ai_reader.exe" icon="✨" tone="ink">
          <p className="muted ai-intro">
            Paste a scholarship link and Gemini will fill in the form and list the documents you need.
          </p>
          <form className="form" onSubmit={readLink} noValidate>
            {!pasteMode ? (
              <label>
                Scholarship link
                <input
                  value={aiUrl}
                  onChange={(e) => setAiUrl(e.target.value)}
                  placeholder="https://www.chevening.org/scholarships/"
                />
              </label>
            ) : (
              <label>
                Page text
                <textarea
                  rows={6}
                  value={aiText}
                  onChange={(e) => setAiText(e.target.value)}
                  placeholder="Open the scholarship page, press Ctrl+A then Ctrl+C, and paste here"
                />
              </label>
            )}
            {aiError && <ErrorBox message={aiError} />}
            <div className="row-between ai-actions">
              <button
                type="button"
                className="link-btn"
                onClick={() => { setPasteMode(!pasteMode); setAiError(""); }}
              >
                {pasteMode ? "← use a link instead" : "site won't load? paste the page text"}
              </button>
              <button className="btn btn-primary" disabled={aiBusy}>
                {aiBusy ? "☕ Reading..." : "✨ Read it"}
              </button>
            </div>
          </form>
          {aiNote && <p className="ai-note">⚠️ {aiNote}</p>}
        </Window>
      )}

      <Window title={isEdit ? "edit_card.txt" : "new_card.txt"} icon="✒️" tone="burgundy">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <ErrorBox message={serverError} />

        <label>
          Name *
          <input value={form.name} onChange={set("name")} placeholder="e.g. Chevening Scholarship" />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </label>

        <div className="form-row">
          <label>
            Provider
            <input value={form.provider} onChange={set("provider")} placeholder="e.g. UK Government" />
          </label>
          <label>
            Country
            <input value={form.country} onChange={set("country")} placeholder="e.g. United Kingdom" />
          </label>
        </div>

        <label>
          Link
          <input value={form.link} onChange={set("link")} placeholder="https://..." />
          {errors.link && <span className="field-error">{errors.link}</span>}
        </label>

        <div className="form-row">
          <label>
            Deadline *
            <input type="date" value={form.deadline} onChange={set("deadline")} />
            {errors.deadline && <span className="field-error">{errors.deadline}</span>}
          </label>
          <label>
            Status
            <select value={form.status} onChange={set("status")}>
              {Object.entries(STATUS_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Notes
          <textarea rows={form.notes.length > 200 ? 8 : 4} value={form.notes} onChange={set("notes")} />
        </label>

        {suggestedDocs.length > 0 && (
          <fieldset className="suggested-docs">
            <legend>Documents the page asks for (become checklist tasks)</legend>
            {suggestedDocs.map((d, i) => (
              <label key={i} className="doc-pick">
                <input
                  type="checkbox"
                  checked={d.keep}
                  onChange={() =>
                    setSuggestedDocs(suggestedDocs.map((x, j) => (j === i ? { ...x, keep: !x.keep } : x)))
                  }
                />
                <span>{d.label}</span>
                <small className="muted">{DOC_TYPES[d.doc_type]}</small>
              </label>
            ))}
          </fieldset>
        )}

        <div className="card-actions">
          <Link className="btn btn-outline" to={isEdit ? `/scholarships/${id}` : "/scholarships"}>
            Cancel
          </Link>
          <button className="btn btn-primary" disabled={submitting}>
            {submitting ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
      </Window>
    </div>
  );
}
