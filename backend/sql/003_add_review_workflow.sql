ALTER TABLE videos ADD COLUMN IF NOT EXISTS processing_status TEXT NOT NULL DEFAULT 'queued';
ALTER TABLE videos ADD COLUMN IF NOT EXISTS processing_error TEXT;
ALTER TABLE videos ADD COLUMN IF NOT EXISTS proxy_key TEXT;
ALTER TABLE videos ADD COLUMN IF NOT EXISTS sprite_key TEXT;
ALTER TABLE videos ADD COLUMN IF NOT EXISTS sprite_meta JSONB;
ALTER TABLE videos ADD COLUMN IF NOT EXISTS waveform JSONB;
ALTER TABLE videos ADD COLUMN IF NOT EXISTS review_status TEXT NOT NULL DEFAULT 'pending';

ALTER TABLE comments ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id);
ALTER TABLE comments ADD COLUMN IF NOT EXISTS author_name TEXT;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS author_role TEXT;

CREATE TABLE IF NOT EXISTS project_reviewers (
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_reviewers_user ON project_reviewers(user_id);
