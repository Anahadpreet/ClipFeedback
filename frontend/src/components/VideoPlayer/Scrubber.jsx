import React, { useEffect, useRef, useState } from "react";
import { formatTimecode } from "../CommentPanel/CommentInput.jsx";

export default function Scrubber({ currentTime, duration, comments, onSeek, sprite, waveform }) {
  const barRef = useRef(null);
  const canvasRef = useRef(null);
  const [hover, setHover] = useState(null);

  const progressPct = duration ? (currentTime / duration) * 100 : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !waveform) return;
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = getComputedStyle(canvas).color;
    waveform.forEach((p, i) => {
      const h = Math.max(2, p * height);
      ctx.fillRect(i, (height - h) / 2, 0.7, h);
    });
  }, [waveform]);

  function handleBarClick(e) {
    if (!barRef.current || !duration) return;
    const rect = barRef.current.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    onSeek(Math.max(0, Math.min(duration, pct * duration)));
  }

  function handleMove(e) {
    if (!barRef.current || !duration) return;
    const rect = barRef.current.getBoundingClientRect();
    const raw = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, raw / rect.width));
    const half = (sprite?.width || 60) / 2 + 4;
    setHover({ x: Math.max(half, Math.min(rect.width - half, raw)), time: pct * duration });
  }

  function thumbStyle(time) {
    const idx = Math.min(sprite.count - 1, Math.floor(time / sprite.interval));
    const col = idx % sprite.cols;
    const row = Math.floor(idx / sprite.cols);
    return {
      width: sprite.width,
      height: sprite.height,
      backgroundImage: `url(${sprite.url})`,
      backgroundSize: `${sprite.cols * sprite.width}px ${sprite.rows * sprite.height}px`,
      backgroundPosition: `-${col * sprite.width}px -${row * sprite.height}px`,
    };
  }

  return (
    <div className="scrubber">
      <div
        className="scrubber-bar"
        ref={barRef}
        onClick={handleBarClick}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        {waveform && (
          <canvas ref={canvasRef} className="scrubber-wave" width={waveform.length} height={64} />
        )}
        <div className="scrubber-progress" style={{ width: `${progressPct}%` }} />
        <div className="scrubber-playhead" style={{ left: `${progressPct}%` }} />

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

        {hover && (
          <div className="scrubber-tip" style={{ left: hover.x }}>
            {sprite && <div className="thumb" style={thumbStyle(hover.time)} />}
            <span>{formatTimecode(hover.time)}</span>
          </div>
        )}
      </div>

      <style>{`
        .scrubber { padding: 10px 0 4px; }
        .scrubber-bar {
          position: relative; height: 40px; cursor: pointer;
          background: var(--panel-raised); border-radius: 6px;
        }
        .scrubber-wave {
          position: absolute; inset: 0; width: 100%; height: 100%;
          color: var(--text-dim); opacity: 0.7; border-radius: 6px; pointer-events: none;
        }
        .scrubber-progress {
          position: absolute; top: 0; left: 0; bottom: 0;
          background: var(--accent); opacity: 0.25;
          border-radius: 6px 0 0 6px; pointer-events: none;
        }
        .scrubber-playhead {
          position: absolute; top: 0; bottom: 0; width: 2px;
          background: var(--accent); pointer-events: none;
        }
        .scrubber-pin {
          position: absolute; top: -7px; width: 10px; height: 14px;
          transform: translateX(-50%); background: var(--accent);
          border: 2px solid var(--bg); border-radius: 3px 3px 8px 8px;
          padding: 0; cursor: pointer; transition: transform 0.12s ease; z-index: 2;
        }
        .scrubber-pin:hover { transform: translateX(-50%) scale(1.2); }
        .scrubber-pin.resolved { background: var(--text-dim); opacity: 0.6; }
        .scrubber-tip {
          position: absolute; bottom: calc(100% + 12px); transform: translateX(-50%);
          display: flex; flex-direction: column; align-items: center; gap: 4px;
          background: var(--panel); border: 1px solid var(--border);
          border-radius: 6px; padding: 4px; pointer-events: none; z-index: 5;
          font-family: var(--mono); font-size: 11px;
        }
        .scrubber-tip .thumb { border-radius: 3px; background-repeat: no-repeat; }
      `}</style>
    </div>
  );
}
