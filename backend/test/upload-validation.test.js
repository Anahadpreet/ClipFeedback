import test from "node:test";
import assert from "node:assert/strict";
import {
  getUploadMetadataError,
  MAX_UPLOAD_BYTES,
  sanitizeFilename,
} from "../src/services/upload-validation.service.js";
import {
  getSignupValidationError,
  normalizeEmail,
} from "../src/services/auth-validation.service.js";

test("accepts supported video metadata within the configured size limit", () => {
  assert.equal(
    getUploadMetadataError({
      filename: "review.mp4",
      contentType: "video/mp4",
      fileSizeBytes: MAX_UPLOAD_BYTES,
    }),
    null
  );
});

test("rejects unsupported formats and oversized or invalid files", () => {
  assert.equal(
    getUploadMetadataError({
      filename: "document.pdf",
      contentType: "application/pdf",
      fileSizeBytes: 1024,
    }),
    "Unsupported video format"
  );
  assert.match(
    getUploadMetadataError({
      filename: "large.mp4",
      contentType: "video/mp4",
      fileSizeBytes: MAX_UPLOAD_BYTES + 1,
    }),
    /upload limit/
  );
  assert.match(
    getUploadMetadataError({
      filename: "empty.mp4",
      contentType: "video/mp4",
      fileSizeBytes: 0,
    }),
    /positive integer/
  );
});

test("strips directory paths and unsafe filename characters", () => {
  assert.equal(sanitizeFilename("../../client cut!.mp4"), "client_cut_.mp4");
  assert.equal(sanitizeFilename("C:\\private\\source.mov"), "source.mov");
});

test("normalizes email and enforces server-side signup password limits", () => {
  assert.equal(normalizeEmail("  Editor@Example.com "), "editor@example.com");
  assert.equal(
    getSignupValidationError({ email: "editor@example.com", password: "long-enough-pass" }),
    null
  );
  assert.match(
    getSignupValidationError({ email: "editor@example.com", password: "short" }),
    /at least 12/
  );
  assert.match(
    getSignupValidationError({
      email: "editor@example.com",
      password: "é".repeat(37),
    }),
    /72 UTF-8 bytes/
  );
});
