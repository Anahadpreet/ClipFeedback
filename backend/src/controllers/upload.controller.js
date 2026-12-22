import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { pool } from "../config/db.js";
import { BUCKET_NAME, r2Client } from "../config/r2.js";
import { generateUploadUrl, generateStreamUrl } from "../services/presign.service.js";
import { getAccessibleVideo } from "../services/project-access.service.js";
import {
  getUploadMetadataError,
  MAX_UPLOAD_BYTES,
  sanitizeFilename,
} from "../services/upload-validation.service.js";

export async function requestUploadUrl(req, res) {
  try {
    const { projectId, filename, contentType, fileSizeBytes } = req.body || {};
    const validationError = getUploadMetadataError({ filename, contentType, fileSizeBytes });
    if (!projectId || validationError) {
      return res.status(400).json({ error: validationError || "projectId is required" });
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

    const videoId = randomUUID();
    const safeFilename = sanitizeFilename(filename);
    const objectKey = `raw/${projectId}/v${nextVersion}/${videoId}/${safeFilename}`;

    const uploadUrl = await generateUploadUrl(objectKey, contentType);

    await pool.query(
      `INSERT INTO videos (id, project_id, version_number, filename, object_key, content_type, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
      [videoId, projectId, nextVersion, safeFilename, objectKey, contentType]
    );

    res.json({ videoId, uploadUrl, objectKey, versionNumber: nextVersion, maxUploadBytes: MAX_UPLOAD_BYTES });
  } catch (err) {
    console.error("[requestUploadUrl]", err);
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
}

export async function confirmUpload(req, res) {
  try {
    const { videoId } = req.body || {};
    if (!videoId) return res.status(400).json({ error: "videoId is required" });

    const pending = await pool.query(
      `SELECT v.object_key, v.content_type
         FROM videos v
         JOIN projects p ON p.id = v.project_id
        WHERE v.id = $1 AND p.owner_id = $2 AND v.status = 'pending'`,
      [videoId, req.user.id]
    );
    if (pending.rowCount === 0) return res.status(404).json({ error: "Pending upload not found" });

    const storedObject = await r2Client.send(new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: pending.rows[0].object_key,
    }));
    const sizeBytes = storedObject.ContentLength;
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_UPLOAD_BYTES) {
      await r2Client.send(new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: pending.rows[0].object_key,
      }));
      return res.status(400).json({ error: "Uploaded video has an invalid size" });
    }
    if (storedObject.ContentType !== pending.rows[0].content_type) {
      await r2Client.send(new DeleteObjectCommand({
        Bucket: BUCKET_NAME,
        Key: pending.rows[0].object_key,
      }));
      return res.status(400).json({ error: "Uploaded video content type does not match the requested type" });
    }

    const result = await pool.query(
      `UPDATE videos v
          SET status = 'uploaded', size_bytes = $2, duration_seconds = NULL,
              processing_status = 'queued'
         FROM projects p
        WHERE v.id = $1 AND p.id = v.project_id AND p.owner_id = $3 AND v.status = 'pending'
        RETURNING v.*`,
      [videoId, sizeBytes, req.user.id]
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
    const v = await getAccessibleVideo(req.params.id, req.user.id);
    if (!v || v.status !== "uploaded") return res.status(404).json({ error: "Video not found" });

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
  try {
    const video = await getAccessibleVideo(req.params.id, req.user.id);
    if (!video) return res.status(404).json({ error: "Video not found" });
    res.json({
      processingStatus: video.processing_status,
      error: video.processing_error,
    });
  } catch (err) {
    console.error("[getVideoStatus]", err);
    res.status(500).json({ error: "Failed to fetch video status" });
  }
}
