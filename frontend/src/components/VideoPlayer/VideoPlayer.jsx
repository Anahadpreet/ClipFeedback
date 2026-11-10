import React, { forwardRef, useEffect, useRef, useState } from "react";
import Scrubber from "./Scrubber.jsx";

const VideoPlayer = forwardRef(function VideoPlayer(
  { originalUrl, proxyUrl, sprite, waveform, comments, onTimeUpdate },
  externalRef
) {
  const internalRef = useRef(null);
  const videoRef = externalRef || internalRef;
  const resumeRef = useRef(null);
  const [quality, setQuality] = useState("auto");
  const [activeSrc, setActiveSrc] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const want = quality === "original" ? originalUrl : proxyUrl || originalUrl;
    if (want === activeSrc) return;
    const v = videoRef.current;
    if (v && activeSrc) resumeRef.current = { time: v.currentTime, playing: !v.paused };
    setActiveSrc(want);
  }, [quality, proxyUrl, originalUrl, activeSrc]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => {
      setCurrentTime(v.currentTime);
      onTimeUpdate?.(v.currentTime);
    };
    const onMeta = () => {
      setDuration(v.duration);
      const r = resumeRef.current;
      if (r) {
        v.currentTime = r.time;
        if (r.playing) v.play().catch(() => {});
        resumeRef.current = null;
      }
    };
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("loadedmetadata", onMeta);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("loadedmetadata", onMeta);
    };
  }, [activeSrc]);

  function seekTo(seconds) {
    if (videoRef.current) videoRef.current.currentTime = seconds;
  }

  const label = !proxyUrl ? "Original · optimizing…" : quality === "original" ? "Original" : "720p proxy";

  return (
    <div className="video-player">
      <video ref={videoRef} src={activeSrc || undefined} controls />
      <Scrubber
        currentTime={currentTime}
        duration={duration}
        comments={comments}
        onSeek={seekTo}
        sprite={sprite}
        waveform={waveform}
      />
      <div className="player-meta">
        <span className="quality-badge">{label}</span>
        {proxyUrl && (
          <button onClick={() => setQuality((q) => (q === "auto" ? "original" : "auto"))}>
            {quality === "auto" ? "Switch to original" : "Switch to 720p"}
          </button>
        )}
      </div>
      <style>{`
        .video-player { width: 100%; }
        .video-player video { width: 100%; border-radius: 8px; background: black; display: block; }
        .player-meta { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--text-dim); }
        .player-meta button {
          background: none; border: 1px solid var(--border); color: var(--text-dim);
          border-radius: 4px; padding: 2px 8px; font-size: 12px; cursor: pointer;
        }
        .quality-badge { font-family: var(--mono); }
      `}</style>
    </div>
  );
});

export default VideoPlayer;
