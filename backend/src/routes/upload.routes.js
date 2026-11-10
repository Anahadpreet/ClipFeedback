import { Router } from "express";
import {
  requestUploadUrl,
  confirmUpload,
  getStreamUrl,
  getVideoStatus,
} from "../controllers/upload.controller.js";

const router = Router();

router.post("/upload/presign", requestUploadUrl);
router.post("/upload/complete", confirmUpload);
router.get("/videos/:id/stream", getStreamUrl);
router.get("/videos/:id/status", getVideoStatus);

export default router;
