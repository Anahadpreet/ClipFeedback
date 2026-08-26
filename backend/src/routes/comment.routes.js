import { Router } from "express";
import { listComments, addComment, resolveComment } from "../controllers/comment.controller.js";

const router = Router();

router.get("/videos/:videoId/comments", listComments);
router.post("/videos/:videoId/comments", addComment);
router.patch("/comments/:commentId", resolveComment);

export default router;
