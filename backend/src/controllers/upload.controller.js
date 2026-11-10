import { v4 as uuidv4 } from "uuid";
import { pool } from "../config/db.js";
import { generateUploadUrl, generateStreamUrl } from "../services/presign.service.js";

export async function requestUploadUrl(req, res) {
  try {
    const { projectId, filename, contentType } = req.body;

    if (!projectId || !filename || !contentType) {
      return res.status(400).json({ error: "projectId, filename and contentType are required" });
    }

    const own = await pool.query(
      `SELECT 1 FROM projects WHERE id = $1 AND owner_id = $2`,
      [projectId, req.user.id]
    );
    if (own.rowCount === 0) {
      return res.status(403).json({ error: "You can only upload to your own projects" });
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
      `UPDATE videos v
          SET status = 'uploaded', size_bytes = $2, duration_seconds = $3,
              processing_status = 'queued'
         FROM projects p
        WHERE v.id = $1 AND p.id = v.project_id AND p.owner_id = $4
        RETURNING v.*`,
      [videoId, sizeBytes || null, durationSeconds || null, req.user.id]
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
    const result = await pool.query("SELECT * FROM videos WHERE id = $1", [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Video not found" });
    const v = result.rows[0];

    const originalUrl = await generateStreamUrl(v.object_key);
    const proxyUrl = v.proxy_key ? await generateStreamUrl(v.proxy_key) : null;
    const sprite =
      v.sprite_key && v.sprite_meta
        ? { url: await generateStreamUrl(v.sprite_key), ...v.sprite_meta }
        : null;

    res.json({
      originalUrl,
      proxyUrl,
      sprite,
      waveform: v.waveform,
      processingStatus: v.processing_status,
      reviewStatus: v.review_status,
      filename: v.filename,
      versionNumber: v.version_number,
      durationSeconds: v.duration_seconds,
    });
  } catch (err) {
    console.error("[getStreamUrl]", err);
    res.status(500).json({ error: "Failed to generate stream URL" });
  }
}
export async function getVideoStatus(req, res) {
  const r = await pool.query(
    "SELECT processing_status, processing_error FROM videos WHERE id = $1",
    [req.params.id]
  );
  if (r.rowCount === 0) return res.status(404).json({ error: "Video not found" });
  res.json({
    processingStatus: r.rows[0].processing_status,
    error: r.rows[0].processing_error,
  });
}
