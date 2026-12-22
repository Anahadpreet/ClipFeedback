import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { HeadBucketCommand } from "@aws-sdk/client-s3";
import uploadRoutes from "./src/routes/upload.routes.js";
import projectRoutes from "./src/routes/project.routes.js";
import commentRoutes from "./src/routes/comment.routes.js";
import authRoutes from "./src/routes/auth.routes.js";
import { requireAuth } from "./src/middleware/auth.middleware.js";
import { startWorker } from "./src/services/processing.service.js";
import { pool } from "./src/config/db.js";
import { BUCKET_NAME, r2Client } from "./src/config/r2.js";

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const allowedOrigins = (process.env.CORS_ORIGINS || (isProduction ? "" : "http://localhost:5173"))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (isProduction && allowedOrigins.length === 0) {
  throw new Error("CORS_ORIGINS must contain the deployed frontend origin in production");
}
if (allowedOrigins.includes("*")) {
  throw new Error("CORS_ORIGINS must list exact origins, not a wildcard");
}

if (isProduction) {
  const requiredStorageEnv = [
    "STORAGE_ENDPOINT",
    "STORAGE_REGION",
    "STORAGE_ACCESS_KEY_ID",
    "STORAGE_SECRET_ACCESS_KEY",
    "STORAGE_BUCKET_NAME",
  ];
  const missingStorageEnv = requiredStorageEnv.filter((key) => !process.env[key]?.trim());
  if (missingStorageEnv.length > 0) {
    throw new Error(`Missing required production settings: ${missingStorageEnv.join(", ")}`);
  }
}

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
}));
app.use(express.json({ limit: "32kb" }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api", apiLimiter);
app.use("/api/signup", authLimiter);
app.use("/api/login", authLimiter);

app.get("/health/live", (_req, res) => res.json({ status: "ok" }));
async function verifyReadiness() {
  await Promise.all([
    pool.query("SELECT email, password_hash, role FROM users LIMIT 0"),
    pool.query("SELECT owner_id, share_token FROM projects LIMIT 0"),
    pool.query("SELECT processing_status, review_status FROM videos LIMIT 0"),
    pool.query("SELECT user_id, author_name FROM comments LIMIT 0"),
    pool.query("SELECT project_id, user_id FROM project_reviewers LIMIT 0"),
  ]);
  await r2Client.send(new HeadBucketCommand({ Bucket: BUCKET_NAME }));
}

app.get("/health/ready", async (_req, res) => {
  try {
    await verifyReadiness();
    res.json({ status: "ready" });
  } catch (err) {
    console.error("[health] Database readiness check failed", err);
    res.status(503).json({ status: "not_ready" });
  }
});

app.use("/api", authRoutes);
app.use("/api", requireAuth);

app.use("/api", uploadRoutes);
app.use("/api", projectRoutes);
app.use("/api", commentRoutes);

app.get("/", (req, res) => {
  res.send("ClipFeedback API is running.");
});

const PORT = process.env.PORT || 4000;

let server;

async function startServer() {
  await verifyReadiness();
  console.log("[startup] Database schema and object storage are ready");
  if (process.env.RUN_WORKER === "true") startWorker();
  server = app.listen(PORT, () => {
    console.log(`[server] Listening on port ${PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`[server] ${signal} received; shutting down`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
}

process.once("SIGINT", () => shutdown("SIGINT").catch((err) => {
  console.error("[server] Shutdown failed", err);
  process.exitCode = 1;
}));
process.once("SIGTERM", () => shutdown("SIGTERM").catch((err) => {
  console.error("[server] Shutdown failed", err);
  process.exitCode = 1;
}));

startServer().catch(async (err) => {
  console.error("[server] Startup failed", err);
  await pool.end();
  process.exitCode = 1;
});
