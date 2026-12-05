import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Window from "../components/Window";
import { ErrorBox } from "../components/Feedback";

export default function Login() {
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (token) return <Navigate to="/dashboard" replace />;

  function validate() {
    const e = {};
    if (!form.username.trim()) e.username = "Username is required.";
    if (!form.password) e.password = "Password is required.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login(form.username.trim(), form.password);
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
      <Window title="library_card.txt" icon="🪪" tone="burgundy" className="auth-card">
      <form className="form" onSubmit={handleSubmit} noValidate>
        <h1>Welcome back</h1>
        <p className="muted">Pull up a chair. Your applications are waiting.</p>
        <ErrorBox message={serverError} />

        <label>
          Username
          <input value={form.username} onChange={set("username")} autoFocus />
          {errors.username && <span className="field-error">{errors.username}</span>}
        </label>

        <label>
          Password
          <input type="password" value={form.password} onChange={set("password")} />
          {errors.password && <span className="field-error">{errors.password}</span>}
        </label>

        <button className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? "Logging in..." : "Login"}
        </button>
        <p className="muted center">
          No account? <Link to="/register">Register</Link>
        </p>
      </form>
      </Window>
    </div>
  );
}
