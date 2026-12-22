import { pool } from "../config/db.js";
import { getAccessibleVideo } from "../services/project-access.service.js";

export async function listComments(req, res) {
  try {
    const { videoId } = req.params;
    const video = await getAccessibleVideo(videoId, req.user.id);
    if (!video) return res.status(404).json({ error: "Video not found" });

    const result = await pool.query(
      `SELECT * FROM comments WHERE video_id = $1 ORDER BY timestamp_seconds ASC`,
      [videoId]
    );
    res.json({ comments: result.rows });
  } catch (err) {
    console.error("[listComments]", err);
    res.status(500).json({ error: "Failed to fetch comments" });
  }
}

export async function addComment(req, res) {
  try {
    const { videoId } = req.params;
    const { timestampSeconds, text } = req.body || {};

    const timestamp = Number(timestampSeconds);
    if (
      timestampSeconds === undefined ||
      timestampSeconds === null ||
      timestampSeconds === "" ||
      !Number.isFinite(timestamp) ||
      timestamp < 0 ||
      typeof text !== "string" ||
      !text.trim()
    ) {
      return res.status(400).json({ error: "timestampSeconds and text are required" });
    }
    const video = await getAccessibleVideo(videoId, req.user.id);
    if (!video) return res.status(404).json({ error: "Video not found" });
    if (video.duration_seconds !== null && timestamp > Number(video.duration_seconds)) {
      return res.status(400).json({ error: "Comment timestamp exceeds the video duration" });
    }

    const authorName = req.user.name || req.user.email.split("@")[0];
    const result = await pool.query(
      `INSERT INTO comments (video_id, timestamp_seconds, text, user_id, author_name, author_role)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [videoId, timestamp, text.trim(), req.user.id, authorName, req.user.role]
    );

    res.status(201).json({ comment: result.rows[0] });
  } catch (err) {
    console.error("[addComment]", err);
    res.status(500).json({ error: "Failed to add comment" });
  }
}

export async function resolveComment(req, res) {
  try {
    const { commentId } = req.params;
    const { resolved } = req.body || {};
    if (resolved !== undefined && typeof resolved !== "boolean") {
      return res.status(400).json({ error: "resolved must be a boolean" });
    }

    const result = await pool.query(
      `UPDATE comments c SET resolved = $2
         FROM videos v, projects p
        WHERE c.id = $1 AND v.id = c.video_id AND p.id = v.project_id AND p.owner_id = $3
        RETURNING c.*`,
      [commentId, resolved !== undefined ? resolved : true, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Comment not found" });
    }

    res.json({ comment: result.rows[0] });
  } catch (err) {
    console.error("[resolveComment]", err);
    res.status(500).json({ error: "Failed to update comment" });
  }
}
