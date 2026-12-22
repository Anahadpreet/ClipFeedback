import React from "react";
import { formatTimecode } from "./CommentInput.jsx";

export default function CommentList({ comments, onJumpTo, onToggleResolved, canResolve }) {
  if (comments.length === 0) {
    return <p className="empty-state">No comments yet — pause the video and leave the first note.</p>;
  }

  return (
    <ul className="comment-list">
      {comments.map((c) => (
        <li key={c.id} className={c.resolved ? "resolved" : ""}>
          {canResolve ? (
            <button className="resolve-toggle" onClick={() => onToggleResolved(c.id, !c.resolved)}
              title={c.resolved ? "Mark as not done" : "Mark as done"}>
              {c.resolved ? "✓" : ""}
            </button>
          ) : (
            c.resolved && <span className="done-label">✓</span>
          )}
          <button className="timecode" onClick={() => onJumpTo(c.timestamp_seconds)}>
            {formatTimecode(c.timestamp_seconds)}
          </button>
          <span className="text">
            {c.author_name && (
              <em style={{ color: "var(--text-dim)" }}>
                {c.author_name}{c.author_role === "editor" ? " (editor)" : ""}:{" "}
              </em>
            )}
            {c.text}
          </span>
        </li>
      ))}

      <style>{`
        .comment-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
        .comment-list li {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          background: var(--panel-raised);
          border-radius: 6px;
          border: 1px solid var(--border);
        }
        .comment-list li.resolved {
          background: transparent;
          border-color: var(--border);
        }
        .comment-list li.resolved .text {
          text-decoration: line-through;
          color: var(--text-dim);
        }
        .timecode {
          font-family: var(--mono);
          font-size: 12px;
          color: var(--accent);
          background: none;
          border: none;
          padding: 0;
          flex-shrink: 0;
        }
        .comment-list li.resolved .timecode { color: var(--text-dim); }
        .text { flex: 1; font-size: 14px; }
        .resolve-toggle {
          background: none;
          border: 1.5px solid var(--text-dim);
          color: transparent;
          border-radius: 50%;
          width: 20px;
          height: 20px;
          font-size: 12px;
          font-weight: 700;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          transition: border-color 0.15s ease, background 0.15s ease;
        }
        .resolve-toggle:hover {
          border-color: var(--accent);
        }
        .comment-list li.resolved .resolve-toggle {
          background: #2ea043;
          border-color: #2ea043;
          color: white;
        }
        .done-label {
          font-size: 11px;
          font-weight: 600;
          color: #2ea043;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          flex-shrink: 0;
        }
        .empty-state { color: var(--text-dim); font-size: 14px; }
      `}</style>
    </ul>
  );
}
