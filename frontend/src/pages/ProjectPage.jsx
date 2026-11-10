import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import VideoPlayer from "../components/VideoPlayer/VideoPlayer.jsx";
import CommentInput from "../components/CommentPanel/CommentInput.jsx";
import CommentList from "../components/CommentPanel/CommentList.jsx";
import UploadDropzone from "../components/Upload/UploadDropzone.jsx";

export default function ProjectPage() {
  const { token } = useParams();
  const videoRef = useRef(null);

  const [project, setProject] = useState(null);
  const [versions, setVersions] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [streamData, setStreamData] = useState(null);
  const [comments, setComments] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadProject = useCallback(async () => {
    const { project, versions } = await api.getProjectByToken(token);
    setProject(project);
    setVersions(versions);
    if (versions.length > 0) setSelectedVideoId(versions[0].id);
    setLoading(false);
  }, [token]);

  useEffect(() => {
    loadProject().catch(console.error);
  }, [loadProject]);

  useEffect(() => {
    if (!selectedVideoId) return;
    api.getStreamUrl(selectedVideoId).then(setStreamData);
    api.listComments(selectedVideoId).then((r) => setComments(r.comments));
  }, [selectedVideoId]);

  async function handleAddComment(timestampSeconds, text) {
    const { comment } = await api.addComment(selectedVideoId, timestampSeconds, text);
    setComments((prev) => [...prev, comment].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds));
  }

  async function handleToggleResolved(commentId, resolved) {
    const { comment } = await api.resolveComment(commentId, resolved);
    setComments((prev) => prev.map((c) => (c.id === comment.id ? comment : c)));
  }

  function jumpTo(seconds) {
    if (videoRef.current) videoRef.current.currentTime = seconds;
  }

  if (loading) return <div className="loading">Loading project...</div>;
  if (!project) return <div className="loading">Project not found.</div>;

  return (
    <div className="project-page">
      <header>
        <div>
          <h1>{project.name}</h1>
          <p className="share-hint">Share this URL — anyone with it can review, no login needed.</p>
        </div>
        <UploadDropzone projectId={project.id} onUploaded={loadProject} />
      </header>

      {versions.length === 0 ? (
        <p className="empty">No versions uploaded yet — upload the first cut above.</p>
      ) : (
        <div className="review-layout">
          <div className="main-col">
            <div className="version-tabs">
              {versions.map((v) => (
                <button
                  key={v.id}
                  className={v.id === selectedVideoId ? "active" : ""}
                  onClick={() => setSelectedVideoId(v.id)}
                >
                  v{v.version_number}
                </button>
              ))}
            </div>

            {streamData && (
              <VideoPlayer
                ref={videoRef}
                originalUrl={streamData.originalUrl}
                proxyUrl={streamData.proxyUrl}
                sprite={streamData.sprite}
                waveform={streamData.waveform}
                comments={comments}
                onTimeUpdate={setCurrentTime}
              />
            )}

            <CommentInput currentTime={currentTime} onSubmit={handleAddComment} />
          </div>

          <aside className="side-col">
            <h2>Comments</h2>
            <CommentList
              comments={comments}
              onJumpTo={jumpTo}
              onToggleResolved={handleToggleResolved}
            />
          </aside>
        </div>
      )}

      <style>{`
        .project-page { max-width: 1100px; margin: 0 auto; padding: 40px 24px; }
        header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 28px;
          gap: 16px;
        }
        h1 { font-size: 24px; margin: 0 0 4px; }
        .share-hint { color: var(--text-dim); font-size: 13px; margin: 0; }
        .loading { padding: 80px; text-align: center; color: var(--text-dim); }
        .empty { color: var(--text-dim); }
        .review-layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
        .main-col { display: flex; flex-direction: column; gap: 14px; }
        .version-tabs { display: flex; gap: 6px; }
        .version-tabs button {
          background: var(--panel);
          border: 1px solid var(--border);
          color: var(--text-dim);
          padding: 6px 12px;
          border-radius: 6px;
          font-family: var(--mono);
          font-size: 13px;
        }
        .version-tabs button.active {
          background: var(--accent);
          border-color: var(--accent);
          color: white;
        }
        .side-col {
          background: var(--panel);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 16px;
        }
        .side-col h2 { font-size: 14px; margin: 0 0 10px; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; }
        @media (max-width: 800px) {
          .review-layout { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  );
}
