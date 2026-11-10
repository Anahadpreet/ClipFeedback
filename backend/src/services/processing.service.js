import { spawn } from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import ffmpegPath from "ffmpeg-static";
import ffprobe from "ffprobe-static";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { r2Client, BUCKET_NAME } from "../config/r2.js";
import { pool } from "../config/db.js";

/* ---------- helpers ---------- */

function run(bin, args, { collectStdout = false } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    const out = [];
    let err = "";
    p.stdout.on("data", (d) => { if (collectStdout) out.push(d); });
    p.stderr.on("data", (d) => { err = (err + d).slice(-4000); });
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0
        ? resolve(Buffer.concat(out))
        : reject(new Error(`${path.basename(bin)} exited ${code}: ${err.slice(-500)}`))
    );
  });
}

async function probe(file) {
  const buf = await run(
    ffprobe.path,
    ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", file],
    { collectStdout: true }
  );
  const j = JSON.parse(buf.toString());
  return {
    duration: parseFloat(j.format.duration) || 0,
    hasAudio: j.streams.some((s) => s.codec_type === "audio"),
  };
}

async function download(key, dest) {
  const { Body } = await r2Client.send(new GetObjectCommand({ Bucket: BUCKET_NAME, Key: key }));
  await pipeline(Body, fs.createWriteStream(dest));
}

async function uploadFile(key, file, contentType) {
  await new Upload({
    client: r2Client,
    params: { Bucket: BUCKET_NAME, Key: key, Body: fs.createReadStream(file), ContentType: contentType },
  }).done();
}

/* ---------- the three outputs ---------- */

// 720p H.264 MP4 with the moov atom up front so playback starts instantly
function makeProxy(input, output) {
  return run(ffmpegPath, [
    "-y", "-i", input,
    "-map", "0:v:0", "-map", "0:a:0?",
    "-vf", "scale=-2:'min(720,ih)'",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart",
    output,
  ]);
}

// one JPEG containing a grid of thumbnails (max 100)
const COLS = 10, MAX_THUMBS = 100, THUMB_W = 160, THUMB_H = 90;
async function makeSprite(input, output, duration) {
  const interval = Math.max(1, Math.ceil(duration / MAX_THUMBS));
  const count = Math.max(1, Math.ceil(duration / interval));
  const rows = Math.ceil(count / COLS);
  const vf =
    `fps=1/${interval},scale=${THUMB_W}:${THUMB_H}:force_original_aspect_ratio=decrease,` +
    `pad=${THUMB_W}:${THUMB_H}:(ow-iw)/2:(oh-ih)/2,tile=${COLS}x${rows}`;
  await run(ffmpegPath, ["-y", "-i", input, "-vf", vf, "-frames:v", "1", "-q:v", "5", output]);
  return { interval, cols: COLS, rows, count, width: THUMB_W, height: THUMB_H };
}

// 600 normalized peaks (0..1) stored as JSON in the DB
const BUCKETS = 600;
async function makeWaveform(input) {
  const pcm = await run(
    ffmpegPath,
    ["-v", "error", "-i", input, "-vn", "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
    { collectStdout: true }
  );
  const samples = Math.floor(pcm.length / 2);
  if (!samples) return null;
  const peaks = [];
  for (let b = 0; b < BUCKETS; b++) {
    const start = Math.floor((b * samples) / BUCKETS);
    const end = Math.max(start + 1, Math.floor(((b + 1) * samples) / BUCKETS));
    let max = 0;
    for (let i = start; i < end && i < samples; i++) {
      const v = Math.abs(pcm.readInt16LE(i * 2));
      if (v > max) max = v;
    }
    peaks.push(max / 32768);
  }
  const top = Math.max(...peaks) || 1;
  return peaks.map((p) => +(p / top).toFixed(3));
}

/* ---------- pipeline ---------- */

async function processVideo(video) {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), "clip-"));
  try {
    const input = path.join(dir, "input");
    await download(video.object_key, input);

    const { duration, hasAudio } = await probe(input);
    const proxyFile = path.join(dir, "proxy.mp4");
    const spriteFile = path.join(dir, "sprite.jpg");

    await makeProxy(input, proxyFile);
    const spriteMeta = await makeSprite(input, spriteFile, duration);
    const waveform = hasAudio ? await makeWaveform(input).catch(() => null) : null;

    const base = `proc/${video.project_id}/v${video.version_number}`;
    const proxyKey = `${base}/proxy_720p.mp4`;
    const spriteKey = `${base}/sprite.jpg`;
    await uploadFile(proxyKey, proxyFile, "video/mp4");
    await uploadFile(spriteKey, spriteFile, "image/jpeg");

    await pool.query(
      `UPDATE videos
          SET processing_status = 'ready', processing_error = NULL,
              proxy_key = $2, sprite_key = $3, sprite_meta = $4, waveform = $5,
              duration_seconds = COALESCE(duration_seconds, $6)
        WHERE id = $1`,
      [video.id, proxyKey, spriteKey, JSON.stringify(spriteMeta),
       waveform ? JSON.stringify(waveform) : null, duration]
    );
  } finally {
    await fsp.rm(dir, { recursive: true, force: true });
  }
}

/* ---------- DB-backed queue (no Redis needed) ---------- */

export function startWorker({ intervalMs = 5000 } = {}) {
  let busy = false;

  // NOTE: assumes a single worker instance. With several, remove this reset.
  pool
    .query(`UPDATE videos SET processing_status='queued' WHERE processing_status='processing'`)
    .catch(console.error);

  async function tick() {
    if (busy) return;
    busy = true;
    try {
      const { rows } = await pool.query(
        `UPDATE videos SET processing_status = 'processing'
          WHERE id = (SELECT id FROM videos
                       WHERE status = 'uploaded' AND processing_status = 'queued'
                       ORDER BY created_at LIMIT 1
                       FOR UPDATE SKIP LOCKED)
        RETURNING *`
      );
      const video = rows[0];
      if (!video) return;
      console.log(`[worker] processing ${video.id} (${video.filename})`);
      try {
        await processVideo(video);
        console.log(`[worker] done ${video.id}`);
      } catch (err) {
        console.error(`[worker] failed ${video.id}`, err);
        await pool.query(
          `UPDATE videos SET processing_status='failed', processing_error=$2 WHERE id=$1`,
          [video.id, String(err.message).slice(0, 500)]
        );
      }
    } finally {
      busy = false;
    }
  }

  setInterval(tick, intervalMs);
  tick();
}