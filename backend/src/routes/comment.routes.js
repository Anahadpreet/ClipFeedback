import { Router } from "express";
import { listComments, addComment, resolveComment } from "../controllers/comment.controller.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/videos/:videoId/comments", listComments);
router.post("/videos/:videoId/comments", addComment);
router.patch("/comments/:commentId", requireRole("editor"), resolveComment);

export default router;
