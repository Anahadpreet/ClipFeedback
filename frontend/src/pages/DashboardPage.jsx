import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [link, setLink] = useState("");
  const navigate = useNavigate();
  const isEditor = user?.role === "editor";

  useEffect(() => {
    api.listProjects().then((r) => setProjects(r.projects)).catch(console.error);
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      const { project } = await api.createProject(name.trim());
      navigate(`/review/${project.share_token}`);
    } finally {
      setCreating(false);
    }
  }

  function openLink(e) {
    e.preventDefault();
    const token = link.trim().split("/review/").pop().split(/[?#]/)[0];
    if (token) navigate(`/review/${token}`);
  }

  return (
    <div className="dashboard">
      <header>
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src="/favicon.svg" alt="" width="34" height="34" />
            ClipFeedback
          </h1>
          <p className="subtitle">Upload once. Review forever. No re-uploads for feedback.</p>
        </div>
        <div className="account-bar">
          <span>{user?.email} · {user?.role}</span>
          <button onClick={logout}>Log out</button>
        </div>
      </header>

      {isEditor ? (
        <form className="create-form" onSubmit={handleCreate}>
          <input
            placeholder="New project name, e.g. Client Wedding Edit"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" disabled={creating || !name.trim()}>
            {creating ? "Creating..." : "Create project"}
          </button>
        </form>
      ) : (
        <form className="create-form" onSubmit={openLink}>
          <input placeholder="Paste a review link you were sent…" value={link}
            onChange={(e) => setLink(e.target.value)} />
          <button type="submit" disabled={!link.trim()}>Open</button>
        </form>
      )}

      <ul className="project-list">
        {projects.map((p) => (
          <li key={p.id}>
            <Link to={`/review/${p.share_token}`}>{p.name}</Link>
            <span className="date">{new Date(p.created_at).toLocaleDateString()}</span>
          </li>
        ))}
        {projects.length === 0 && (
          <p className="empty">
            {isEditor ? "No projects yet — create your first one above." : "Nothing here yet. Paste a review link above."}
          </p>
        )}
      </ul>

      <style>{`
        .dashboard { max-width: 640px; margin: 0 auto; padding: 64px 24px; }
        header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; gap: 16px; }
        .account-bar { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--text-dim); }
        .account-bar button {
          background: var(--panel-raised);
          border: 1px solid var(--border);
          color: var(--text);
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 13px;
        }
        h1 { font-size: 32px; margin: 0 0 4px; letter-spacing: -0.02em; }
        .subtitle { color: var(--text-dim); margin: 0; }
        .create-form { display: flex; gap: 8px; margin-bottom: 32px; }
        .create-form input {
          flex: 1;
          background: var(--panel);
          border: 1px solid var(--border);
          color: var(--text);
          padding: 10px 12px;
          border-radius: 6px;
          font-size: 14px;
        }
        .create-form button {
          background: var(--accent);
          color: white;
          border: none;
          padding: 10px 18px;
          border-radius: 6px;
          font-weight: 600;
          font-size: 14px;
        }
        .create-form button:disabled { opacity: 0.5; }
        .project-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
        .project-list li {
          display: flex;
          justify-content: space-between;
          padding: 12px 14px;
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 6px;
        }
        .project-list a { text-decoration: none; font-weight: 500; }
        .date { color: var(--text-dim); font-size: 13px; }
        .empty { color: var(--text-dim); }
      `}</style>
    </div>
  );
}
