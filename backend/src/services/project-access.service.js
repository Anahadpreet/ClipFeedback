import { pool } from "../config/db.js";

export async function getAccessibleVideo(videoId, userId) {
  const result = await pool.query(
    `SELECT v.*
       FROM videos v
       JOIN projects p ON p.id = v.project_id
      WHERE v.id = $1
        AND (
          p.owner_id = $2
          OR EXISTS (
            SELECT 1 FROM project_reviewers r
             WHERE r.project_id = p.id AND r.user_id = $2
          )
        )`,
    [videoId, userId]
  );
  return result.rows[0] || null;
}
