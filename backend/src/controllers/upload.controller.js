import { v4 as uuidv4 } from "uuid";
import { pool } from "../config/db.js";
import { generateUploadUrl, generateStreamUrl } from "../services/presign.service.js";

export async function requestUploadUrl(req, res) {
  try {
    const { projectId, filename, contentType } = req.body;

    if (!projectId || !filename || !contentType) {
      return res.status(400).json({ error: "projectId, filename and contentType are required" });
    }

    const versionResult = await pool.query(
      `SELECT COALESCE(MAX(version_number), 0) + 1 AS next_version
       FROM videos WHERE project_id = $1`,
      [projectId]
    );
    const nextVersion = versionResult.rows[0].next_version;

    const videoId = uuidv4();
    const objectKey = `raw/${projectId}/v${nextVersion}/${filename}`;

    const uploadUrl = await generateUploadUrl(objectKey, contentType);

    await pool.query(
      `INSERT INTO videos (id, project_id, version_number, filename, object_key, content_type, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
      [videoId, projectId, nextVersion, filename, objectKey, contentType]
    );

    res.json({ videoId, uploadUrl, objectKey, versionNumber: nextVersion });
  } catch (err) {
    console.error("[requestUploadUrl]", err);
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
}

export async function confirmUpload(req, res) {
  try {
    const { videoId, sizeBytes, durationSeconds } = req.body;

    const result = await pool.query(
      `UPDATE videos SET status = 'uploaded', size_bytes = $2, duration_seconds = $3
       WHERE id = $1 RETURNING *`,
      [videoId, sizeBytes || null, durationSeconds || null]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Video not found" });
    }

    res.json({ video: result.rows[0] });
  } catch (err) {
    console.error("[confirmUpload]", err);
    res.status(500).json({ error: "Failed to confirm upload" });
  }
}

export async function getStreamUrl(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query("SELECT * FROM videos WHERE id = $1", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Video not found" });
    }

    const video = result.rows[0];
    const streamUrl = await generateStreamUrl(video.object_key);

    res.json({
      streamUrl,
      filename: video.filename,
      versionNumber: video.version_number,
      durationSeconds: video.duration_seconds,
    });
  } catch (err) {
    console.error("[getStreamUrl]", err);
    res.status(500).json({ error: "Failed to generate stream URL" });
  }
}
