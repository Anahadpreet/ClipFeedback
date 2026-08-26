import React, { useRef, useState } from "react";
import { api, uploadDirectToStorage } from "../../api/client.js";

export default function UploadDropzone({ projectId, onUploaded }) {
  const inputRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  async function handleFile(file) {
    if (!file) return;
    setError(null);
    setProgress(0);
    try {
      const { videoId, uploadUrl } = await api.requestUploadUrl(
        projectId,
        file.name,
        file.type || "video/mp4"
      );

      await uploadDirectToStorage(uploadUrl, file, setProgress);

      const duration = await readVideoDuration(file);

      await api.confirmUpload(videoId, file.size, duration);
      setProgress(null);
      onUploaded?.();
    } catch (err) {
      console.error(err);
      setError(err.message || "Upload failed");
      setProgress(null);
    }
  }

  function readVideoDuration(file) {
    return new Promise((resolve) => {
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(video.src);
        resolve(video.duration || null);
      };
      video.onerror = () => resolve(null);
      video.src = URL.createObjectURL(file);
    });
  }

  return (
    <div className="dropzone">
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        hidden
        onChange={(e) => handleFile(e.target.files[0])}
      />

      {progress === null ? (
        <button className="dropzone-btn" onClick={() => inputRef.current?.click()}>
          Upload a version
        </button>
      ) : (
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
          <span>{progress}%</span>
        </div>
      )}

      {error && <p className="upload-error">{error}</p>}

      <style>{`
        .dropzone-btn {
          background: var(--accent);
          color: white;
          border: none;
          padding: 10px 18px;
          border-radius: 6px;
          font-weight: 600;
          font-size: 14px;
        }
        .progress-bar {
          position: relative;
          width: 220px;
          height: 32px;
          background: var(--panel-raised);
          border-radius: 6px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .progress-fill {
          position: absolute;
          top: 0; left: 0; bottom: 0;
          background: var(--accent-dim);
          transition: width 0.15s ease;
        }
        .progress-bar span {
          position: relative;
          font-family: var(--mono);
          font-size: 12px;
        }
        .upload-error { color: var(--accent); font-size: 13px; margin-top: 6px; }
      `}</style>
    </div>
  );
}
