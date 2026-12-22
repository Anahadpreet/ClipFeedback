import { Router } from "express";
import { requestUploadUrl, confirmUpload, getStreamUrl, getVideoStatus } from "../controllers/upload.controller.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/upload/presign", requireRole("editor"), requestUploadUrl);
router.post("/upload/complete", requireRole("editor"), confirmUpload);
router.get("/videos/:id/stream", getStreamUrl);
router.get("/videos/:id/status", getVideoStatus);

export default router;
