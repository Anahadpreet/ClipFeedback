import { Router } from "express";
import {
  requestUploadUrl,
  confirmUpload,
  getStreamUrl,
} from "../controllers/upload.controller.js";

const router = Router();

router.post("/upload/presign", requestUploadUrl);
router.post("/upload/complete", confirmUpload);
router.get("/videos/:id/stream", getStreamUrl);

export default router;
