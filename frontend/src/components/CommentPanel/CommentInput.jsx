import React, { useState } from "react";

function formatTimecode(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 10);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${ms}`;
}

export default function CommentInput({ currentTime, onSubmit }) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit(currentTime, text.trim());
      setText("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="comment-input" onSubmit={handleSubmit}>
      <div className="timecode-badge">{formatTimecode(currentTime)}</div>
      <input
        type="text"
        placeholder="Leave a note at this moment..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" disabled={submitting || !text.trim()}>
        {submitting ? "..." : "Pin"}
      </button>

      <style>{`
        .comment-input {
          display: flex;
          gap: 8px;
          align-items: center;
          padding: 10px;
          background: var(--panel-raised);
          border-radius: 8px;
          border: 1px solid var(--border);
        }
        .timecode-badge {
          font-family: var(--mono);
          font-size: 12px;
          color: var(--accent);
          background: var(--panel);
          padding: 4px 8px;
          border-radius: 4px;
          white-space: nowrap;
        }
        .comment-input input {
          flex: 1;
          background: transparent;
          border: none;
          color: var(--text);
          font-size: 14px;
          outline: none;
        }
        .comment-input button {
          background: var(--accent);
          color: white;
          border: none;
          padding: 6px 14px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
        }
        .comment-input button:disabled { opacity: 0.5; cursor: default; }
      `}</style>
    </form>
  );
}

export { formatTimecode };
