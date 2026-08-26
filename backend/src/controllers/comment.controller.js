import { pool } from "../config/db.js";

export async function listComments(req, res) {
  try {
    const { videoId } = req.params;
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
    const { timestampSeconds, text } = req.body;

    if (timestampSeconds === undefined || !text) {
      return res.status(400).json({ error: "timestampSeconds and text are required" });
    }

    const result = await pool.query(
      `INSERT INTO comments (video_id, timestamp_seconds, text)
       VALUES ($1, $2, $3) RETURNING *`,
      [videoId, timestampSeconds, text]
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
    const { resolved } = req.body;

    const result = await pool.query(
      `UPDATE comments SET resolved = $2 WHERE id = $1 RETURNING *`,
      [commentId, resolved !== undefined ? resolved : true]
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
