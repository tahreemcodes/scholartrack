import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Window from "../components/Window";
import { ErrorBox } from "../components/Feedback";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { token, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (token) return <Navigate to="/dashboard" replace />;

  function validate() {
    const e = {};
    if (form.username.trim().length < 3) e.username = "Username must be at least 3 characters.";
    if (!EMAIL_RE.test(form.email)) e.email = "Enter a valid email address.";
    if (form.password.length < 8) e.password = "Password must be at least 8 characters.";
    if (form.password !== form.confirm) e.confirm = "Passwords do not match.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register(form.username.trim(), form.email.trim(), form.password);
      navigate("/dashboard");
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="auth-page">
      <Window title="new_library_card.txt" icon="🪪" tone="sage" className="auth-card">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <h1>Create account</h1>
        <p className="muted">Get a library card and start your reading list.</p>
        <ErrorBox message={serverError} />

        <label>
          Username
          <input value={form.username} onChange={set("username")} autoFocus />
          {errors.username && <span className="field-error">{errors.username}</span>}
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={set("email")} />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={set("password")} />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </label>
        <label>
          Confirm password
          <input type="password" value={form.confirm} onChange={set("confirm")} />
          {errors.confirm && <span className="field-error">{errors.confirm}</span>}
        </label>

        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Creating account..." : "Register"}
        </button>
        <p className="muted center">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>
      </Window>
    </div>
  );
}
