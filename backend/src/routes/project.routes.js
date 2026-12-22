import { Router } from "express";
import {
  createProject,
  getProjectByToken,
  listProjects,
  setReviewStatus,
} from "../controllers/project.controller.js";
import { requireRole } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/projects", requireRole("editor"), createProject);
router.get("/projects", listProjects);
router.get("/projects/by-token/:token", getProjectByToken);
router.post("/videos/:videoId/review-status", requireRole("reviewer"), setReviewStatus);

export default router;
