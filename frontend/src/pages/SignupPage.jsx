import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import PasswordInput from "../components/PasswordInput.jsx";

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("editor");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup(email, password, name, role);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Signup failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <form onSubmit={handleSubmit}>
        <h1>Create an account</h1>
        <div className="role-picker">
          {[
            ["editor", "I'm an editor", "Upload videos, manage versions, resolve notes"],
            ["reviewer", "I'm a reviewer", "Watch, comment and approve. No uploads"],
          ].map(([value, title, desc]) => (
            <button type="button" key={value}
              className={role === value ? "active" : ""} onClick={() => setRole(value)}>
              <strong>{title}</strong><span>{desc}</span>
            </button>
          ))}
        </div>
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <PasswordInput
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={12}
          maxLength={72}
        />
        {error && <p className="auth-error">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? "Creating account..." : "Sign up"}
        </button>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>

      <style>{`
        .auth-page { display: flex; align-items: center; justify-content: center; min-height: 100vh; }
        .auth-page form {
          width: 320px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background: var(--panel);
          border: 1px solid var(--border);
          padding: 28px;
          border-radius: 10px;
        }
        .auth-page h1 { font-size: 20px; margin: 0 0 8px; }
        .auth-page input {
          background: var(--panel-raised);
          border: 1px solid var(--border);
          color: var(--text);
          padding: 10px 12px;
          border-radius: 6px;
          font-size: 14px;
        }
        .auth-page button {
          background: var(--accent);
          color: white;
          border: none;
          padding: 10px;
          border-radius: 6px;
          font-weight: 600;
          margin-top: 4px;
        }
        .auth-page button:disabled { opacity: 0.6; }
        .auth-page .role-picker { display: flex; gap: 8px; }
        .auth-page .role-picker button {
          flex: 1; text-align: left; display: flex; flex-direction: column; gap: 4px;
          background: var(--panel-raised); border: 1px solid var(--border); color: var(--text);
          padding: 10px; font-weight: 400;
        }
        .auth-page .role-picker button span { font-size: 11px; color: var(--text-dim); }
        .auth-page .role-picker button.active { border-color: var(--accent); }
        .auth-error { color: var(--accent); font-size: 13px; margin: 0; }
        .auth-switch { font-size: 13px; color: var(--text-dim); margin: 8px 0 0; text-align: center; }
        .auth-switch a { color: var(--accent); }
      `}</style>
    </div>
  );
}
