import React, { useRef } from "react";

export default function Scrubber({ currentTime, duration, comments, onSeek }) {
  const barRef = useRef(null);

  const progressPct = duration ? (currentTime / duration) * 100 : 0;

  function handleBarClick(e) {
    if (!barRef.current || !duration) return;
    const rect = barRef.current.getBoundingClientRect();
    const clickPct = (e.clientX - rect.left) / rect.width;
    onSeek(Math.max(0, Math.min(duration, clickPct * duration)));
  }

  return (
    <div className="scrubber">
      <div className="scrubber-bar" ref={barRef} onClick={handleBarClick}>
        <div className="scrubber-progress" style={{ width: `${progressPct}%` }} />

        {comments.map((c) => {
          const pct = duration ? (c.timestamp_seconds / duration) * 100 : 0;
          return (
            <button
              key={c.id}
              className={`scrubber-pin ${c.resolved ? "resolved" : ""}`}
              style={{ left: `${pct}%` }}
              title={c.text}
              onClick={(e) => {
                e.stopPropagation();
                onSeek(c.timestamp_seconds);
              }}
            />
          );
        })}
      </div>

      <style>{`
        .scrubber { padding: 4px 0; }
        .scrubber-bar {
          position: relative;
          height: 8px;
          background: var(--panel-raised);
          border-radius: 4px;
          cursor: pointer;
        }
        .scrubber-progress {
          position: absolute;
          top: 0; left: 0; bottom: 0;
          background: var(--accent);
          border-radius: 4px;
          pointer-events: none;
        }
        .scrubber-pin {
          position: absolute;
          top: -5px;
          width: 12px;
          height: 18px;
          transform: translateX(-50%);
          background: var(--accent);
          border: 2px solid var(--bg);
          border-radius: 3px 3px 8px 8px;
          padding: 0;
          cursor: pointer;
          transition: transform 0.12s ease;
        }
        .scrubber-pin:hover { transform: translateX(-50%) scale(1.2); }
        .scrubber-pin.resolved {
          background: var(--text-dim);
          opacity: 0.6;
        }
      `}</style>
    </div>
  );
}
