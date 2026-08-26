import { pool } from "../config/db.js";

export async function createProject(req, res) {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: "name is required" });

    const result = await pool.query(
      `INSERT INTO projects (name, owner_id) VALUES ($1, $2) RETURNING *`,
      [name, req.user.id]
    );

    res.json({ project: result.rows[0] });
  } catch (err) {
    console.error("[createProject]", err);
    res.status(500).json({ error: "Failed to create project" });
  }
}

export async function getProjectByToken(req, res) {
  try {
    const { token } = req.params;

    const projectResult = await pool.query(
      `SELECT * FROM projects WHERE share_token = $1`,
      [token]
    );
    if (projectResult.rowCount === 0) {
      return res.status(404).json({ error: "Project not found" });
    }
    const project = projectResult.rows[0];

    const versionsResult = await pool.query(
      `SELECT id, version_number, filename, status, duration_seconds, created_at
       FROM videos
       WHERE project_id = $1 AND status = 'uploaded'
       ORDER BY version_number DESC`,
      [project.id]
    );

    res.json({ project, versions: versionsResult.rows });
  } catch (err) {
    console.error("[getProjectByToken]", err);
    res.status(500).json({ error: "Failed to fetch project" });
  }
}

export async function listProjects(req, res) {
  try {
    const result = await pool.query(
      `SELECT * FROM projects WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [req.user.id]
    );
    res.json({ projects: result.rows });
  } catch (err) {
    console.error("[listProjects]", err);
    res.status(500).json({ error: "Failed to list projects" });
  }
}
