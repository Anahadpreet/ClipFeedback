import { Router } from "express";
import { createProject, getProjectByToken, listProjects } from "../controllers/project.controller.js";

const router = Router();

router.post("/projects", createProject);
router.get("/projects", listProjects);
router.get("/projects/by-token/:token", getProjectByToken);

export default router;
