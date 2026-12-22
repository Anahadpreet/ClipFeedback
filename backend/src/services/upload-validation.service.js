const DEFAULT_MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;
const configuredMax = Number(process.env.MAX_UPLOAD_BYTES || DEFAULT_MAX_UPLOAD_BYTES);

if (!Number.isSafeInteger(configuredMax) || configuredMax <= 0) {
  throw new Error("MAX_UPLOAD_BYTES must be a positive safe integer");
}

export const MAX_UPLOAD_BYTES = configuredMax;

const ALLOWED_CONTENT_TYPES = new Set([
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
  "video/ogg",
  "video/x-msvideo",
  "video/mpeg",
  "video/3gpp",
]);

export function getUploadMetadataError({ filename, contentType, fileSizeBytes }) {
  if (typeof filename !== "string" || !filename.trim()) return "filename is required";
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) return "Unsupported video format";
  if (!Number.isSafeInteger(fileSizeBytes) || fileSizeBytes <= 0) {
    return "fileSizeBytes must be a positive integer";
  }
  if (fileSizeBytes > MAX_UPLOAD_BYTES) {
    const limitMiB = Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024));
    return `Video exceeds the ${limitMiB} MiB upload limit`;
  }
  return null;
}

export function sanitizeFilename(filename) {
  const basename = filename.replace(/\\/g, "/").split("/").pop() || "";
  return basename.replace(/[^\w.-]/g, "_").slice(0, 200) || "video";
}
