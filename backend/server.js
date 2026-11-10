import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import uploadRoutes from "./src/routes/upload.routes.js";
import projectRoutes from "./src/routes/project.routes.js";
import commentRoutes from "./src/routes/comment.routes.js";
import authRoutes from "./src/routes/auth.routes.js";
import { requireAuth } from "./src/middleware/auth.middleware.js";
import { startWorker } from "./src/services/processing.service.js";
import "./src/config/db.js"; 

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public")); // serves our test-upload.html

app.use("/api", authRoutes);
app.use("/api", requireAuth);

app.use("/api", uploadRoutes);
app.use("/api", projectRoutes);
app.use("/api", commentRoutes);

app.get("/", (req, res) => {
  res.send("Video review backend is running. Open /test-upload.html to try Step 1.");
});

const PORT = process.env.PORT || 4000;
if (process.env.RUN_WORKER === "true") startWorker();

app.listen(PORT, () => {
  console.log(`[server] Listening on http://localhost:${PORT}`);
});
