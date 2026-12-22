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
    const projectResult = await pool.query(`SELECT * FROM projects WHERE share_token = $1`, [token]);
    if (projectResult.rowCount === 0) return res.status(404).json({ error: "Project not found" });
    const p = projectResult.rows[0];
    const isOwner = p.owner_id === req.user.id;

    if (!isOwner) {
      await pool.query(
        `INSERT INTO project_reviewers (project_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [p.id, req.user.id]
      );
    }

    const versionsResult = await pool.query(
      `SELECT id, version_number, filename, status, processing_status, review_status,
              duration_seconds, created_at
         FROM videos
        WHERE project_id = $1 AND status = 'uploaded'
        ORDER BY version_number DESC`,
      [p.id]
    );

    res.json({
      project: { id: p.id, name: p.name, share_token: p.share_token, created_at: p.created_at },
      versions: versionsResult.rows,
      isOwner,
    });
  } catch (err) {
    console.error("[getProjectByToken]", err);
    res.status(500).json({ error: "Failed to fetch project" });
  }
}

export async function listProjects(req, res) {
  try {
    const result =
      req.user.role === "editor"
        ? await pool.query(
            `SELECT * FROM projects WHERE owner_id = $1 ORDER BY created_at DESC LIMIT 50`,
            [req.user.id]
          )
        : await pool.query(
            `SELECT p.* FROM projects p
               JOIN project_reviewers r ON r.project_id = p.id
              WHERE r.user_id = $1 ORDER BY r.joined_at DESC LIMIT 50`,
            [req.user.id]
          );
    res.json({ projects: result.rows });
  } catch (err) {
    console.error("[listProjects]", err);
    res.status(500).json({ error: "Failed to list projects" });
  }
}

export async function setReviewStatus(req, res) {
  try {
    const { status } = req.body || {};
    if (!["pending", "approved", "changes_requested"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    const r = await pool.query(
      `UPDATE videos v SET review_status = $2
         FROM projects p
        WHERE v.id = $1 AND p.id = v.project_id
          AND EXISTS (
            SELECT 1 FROM project_reviewers r
             WHERE r.project_id = p.id AND r.user_id = $3
          )
        RETURNING v.id, v.review_status`,
      [req.params.videoId, status, req.user.id]
    );
    if (r.rowCount === 0) return res.status(404).json({ error: "Video not found" });
    res.json(r.rows[0]);
  } catch (err) {
    console.error("[setReviewStatus]", err);
    res.status(500).json({ error: "Failed to update review status" });
  }
}
