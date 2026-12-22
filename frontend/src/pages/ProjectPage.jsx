import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import VideoPlayer from "../components/VideoPlayer/VideoPlayer.jsx";
import CommentInput from "../components/CommentPanel/CommentInput.jsx";
import CommentList from "../components/CommentPanel/CommentList.jsx";
import UploadDropzone from "../components/Upload/UploadDropzone.jsx";

export default function ProjectPage() {
  const { token } = useParams();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const isReviewer = user?.role === "reviewer";
  const [project, setProject] = useState(null);
  const [versions, setVersions] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [media, setMedia] = useState(null);
  const [comments, setComments] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reviewMsg, setReviewMsg] = useState(null);

  const loadProject = useCallback(async () => {
    const { project, versions, isOwner } = await api.getProjectByToken(token);
    setProject(project);
    setVersions(versions);
    setIsOwner(isOwner);
    if (versions.length > 0) setSelectedVideoId(versions[0].id);
    setLoading(false);
  }, [token]);

  const loadMedia = useCallback(async (id) => setMedia(await api.getStreamUrl(id)), []);

  useEffect(() => {
    loadProject().catch((err) => {
      setLoadError(err.message || "Could not load this project");
      setLoading(false);
    });
  }, [loadProject]);

  useEffect(() => {
    if (!selectedVideoId) return;
    setMedia(null);
    loadMedia(selectedVideoId).catch(console.error);
    api.listComments(selectedVideoId).then((r) => setComments(r.comments));
  }, [selectedVideoId, loadMedia]);

  useEffect(() => {
    if (!media || !["queued", "processing"].includes(media.processingStatus)) return;
    const timer = setInterval(async () => {
      const status = await api.getVideoStatus(selectedVideoId).catch(() => null);
      if (status?.processingStatus === "ready") {
        clearInterval(timer);
        loadMedia(selectedVideoId);
      }
      if (status?.processingStatus === "failed") {
        clearInterval(timer);
        setMedia((current) => ({ ...current, processingStatus: "failed" }));
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [media?.processingStatus, selectedVideoId, loadMedia]);

  async function handleAddComment(timestampSeconds, text) {
    const { comment } = await api.addComment(selectedVideoId, timestampSeconds, text);
    setComments((prev) => [...prev, comment].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds));
  }

  async function handleToggleResolved(commentId, resolved) {
    const { comment } = await api.resolveComment(commentId, resolved);
    setComments((prev) => prev.map((c) => (c.id === comment.id ? comment : c)));
  }

  const current = versions.find((v) => v.id === selectedVideoId);

  async function handleReview(status) {
    setReviewMsg(null);
    const next = current?.review_status === status ? "pending" : status;
    try {
      await api.setReviewStatus(selectedVideoId, next);
      setVersions((vs) => vs.map((v) => (
        v.id === selectedVideoId ? { ...v, review_status: next } : v
      )));
    } catch (err) {
      setReviewMsg(err.message || "Could not save your decision");
    }
  }

  function jumpTo(seconds) {
    if (videoRef.current) videoRef.current.currentTime = seconds;
  }

  if (loading) return <div className="loading">Loading project...</div>;
  if (loadError) return <div className="loading">{loadError}</div>;
  if (!project) return <div className="loading">Project not found.</div>;

  return (
    <div className="project-page">
      <header>
        <div>
          <h1>{project.name}</h1>
          <p className="share-hint">Share this URL with reviewers. They sign in with a Reviewer account to comment.</p>
        </div>
        {isOwner && (
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={() => navigator.clipboard.writeText(window.location.href)}>Copy review link</button>
            <UploadDropzone projectId={project.id} onUploaded={loadProject} />
          </div>
        )}
      </header>

      {versions.length === 0 ? (
        <p className="empty">{isOwner ? "No versions uploaded yet — upload the first cut above." : "No versions uploaded yet."}</p>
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
                  v{v.version_number} {v.review_status === "approved" ? "✓" : v.review_status === "changes_requested" ? "✎" : ""}
                </button>
              ))}
            </div>
            {current?.review_status === "approved" && <span className="status-pill ok">✓ Approved</span>}
            {current?.review_status === "changes_requested" && (
              <span className="status-pill warn">✎ Changes requested</span>
            )}

            {media && (
              <VideoPlayer
                key={selectedVideoId}
                ref={videoRef}
                originalUrl={media.originalUrl}
                proxyUrl={media.proxyUrl}
                sprite={media.sprite}
                waveform={media.waveform}
                comments={comments}
                onTimeUpdate={setCurrentTime}
              />
            )}

            <CommentInput currentTime={currentTime} onSubmit={handleAddComment} />
            {isReviewer && current && (
              <div className="review-block">
                <div className="review-actions">
                  <button
                    className={current.review_status === "approved" ? "active ok" : ""}
                    onClick={() => handleReview("approved")}
                  >
                    ✓ Approve this version
                  </button>
                  <button
                    className={current.review_status === "changes_requested" ? "active warn" : ""}
                    onClick={() => handleReview("changes_requested")}
                  >
                    ✎ Request changes
                  </button>
                </div>
                {current.review_status !== "pending" && (
                  <p className="review-state">
                    You marked this version as{" "}
                    <strong>{current.review_status === "approved" ? "approved" : "needs changes"}</strong>.
                    Click the same button again to undo.
                  </p>
                )}
                {reviewMsg && <p className="review-error">{reviewMsg}</p>}
              </div>
            )}
          </div>

          <aside className="side-col">
            <h2>Comments</h2>
            <CommentList
              comments={comments}
              onJumpTo={jumpTo}
              onToggleResolved={handleToggleResolved}
              canResolve={isOwner}
            />
          </aside>
        </div>
      )}

      <style>{`
        .project-page { max-width: 1100px; margin: 0 auto; padding: 40px 24px; }
        header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; gap: 16px; }
        h1 { font-size: 24px; margin: 0 0 4px; }
        .share-hint { color: var(--text-dim); font-size: 13px; margin: 0; }
        .loading { padding: 80px; text-align: center; color: var(--text-dim); }
        .empty { color: var(--text-dim); }
        .review-layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start; }
        .main-col { display: flex; flex-direction: column; gap: 14px; }
        .version-tabs { display: flex; gap: 6px; }
        .version-tabs button { background: var(--panel); border: 1px solid var(--border); color: var(--text-dim);
          padding: 6px 12px; border-radius: 6px; font-family: var(--mono); font-size: 13px; }
        .version-tabs button.active { background: var(--accent); border-color: var(--accent); color: white; }
        .status-pill { font-size: 12px; padding: 3px 10px; border-radius: 12px; align-self: flex-start; }
        .status-pill.ok { background: #1f6f43; color: white; }
        .status-pill.warn { background: #8a5a12; color: white; }
        .side-col { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 16px; }
        .side-col h2 { font-size: 14px; margin: 0 0 10px; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; }
        .review-actions { display: flex; gap: 8px; }
        .review-actions button { flex: 1; background: var(--panel); border: 1px solid var(--border);
          color: var(--text); padding: 10px; border-radius: 6px; cursor: pointer; }
        .review-actions button:hover { border-color: var(--text-dim); }
        .review-actions button.active.ok { background: #1f6f43; border-color: #2e9d62; color: white; }
        .review-actions button.active.warn { background: #8a5a12; border-color: #c28a2a; color: white; }
        .review-state { font-size: 12px; color: var(--text-dim); margin: 8px 0 0; }
        .review-error { font-size: 12px; color: var(--accent); margin: 8px 0 0; }
        @media (max-width: 800px) { .review-layout { grid-template-columns: 1fr; } }
      `}</style>
    </div>
  );
}
