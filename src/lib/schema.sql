-- ─────────────────────────────────────────────
-- NomadManager PostgreSQL Schema
-- Run via: npx ts-node src/lib/migrate.ts
-- ─────────────────────────────────────────────

-- Extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Users ───────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Groups ──────────────────────────────────
CREATE TABLE IF NOT EXISTS groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Group Members ────────────────────────────
CREATE TABLE IF NOT EXISTS group_members (
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  PRIMARY KEY (group_id, user_id)
);

-- ─── Roles ───────────────────────────────────
-- is_everyone: TRUE means this is the "Everyone" (default) role
CREATE TABLE IF NOT EXISTS roles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL UNIQUE,
  description   TEXT,
  is_everyone   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Permissions ─────────────────────────────
-- Each row is one permission rule attached to a role.
--
-- action        : e.g. 'job:read', 'job:submit', 'job:stop', 'job:purge', 'job:edit', 'admin:*'
-- effect        : 'allow' | 'deny'
-- namespaces    : JSON array of allowed namespace globs, e.g. ["*"] or ["prod","staging"]
-- job_patterns  : JSON array of glob patterns for allowed job IDs, e.g. ["*"] or ["web-*","api-*"]
-- denied_jobs   : JSON array of explicitly denied job IDs / patterns (overrides allowed)
CREATE TABLE IF NOT EXISTS permissions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id       UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  action        TEXT NOT NULL,
  effect        TEXT NOT NULL DEFAULT 'allow' CHECK (effect IN ('allow', 'deny')),
  namespaces    JSONB NOT NULL DEFAULT '["*"]',
  job_patterns  JSONB NOT NULL DEFAULT '["*"]',
  denied_jobs   JSONB NOT NULL DEFAULT '[]',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── User ↔ Role assignments ─────────────────
CREATE TABLE IF NOT EXISTS user_roles (
  user_id     UUID NOT NULL REFERENCES users(id)  ON DELETE CASCADE,
  role_id     UUID NOT NULL REFERENCES roles(id)  ON DELETE CASCADE,
  PRIMARY KEY (user_id, role_id)
);

-- ─── Group ↔ Role assignments ────────────────
CREATE TABLE IF NOT EXISTS group_roles (
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  role_id     UUID NOT NULL REFERENCES roles(id)  ON DELETE CASCADE,
  PRIMARY KEY (group_id, role_id)
);

-- ─── Per-user Settings ───────────────────────
CREATE TABLE IF NOT EXISTS user_settings (
  user_id     UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  nomad_url   TEXT NOT NULL DEFAULT 'http://localhost:4646',
  consul_url  TEXT NOT NULL DEFAULT 'http://localhost:8500',
  nomad_token TEXT NOT NULL DEFAULT '',
  consul_token TEXT NOT NULL DEFAULT '',
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Indexes ─────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_permissions_role_id ON permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id  ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_group_roles_group_id ON group_roles(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON group_members(user_id);

-- ─── Seed: Everyone role ─────────────────────
INSERT INTO roles (name, description, is_everyone)
VALUES ('Everyone', 'Default role applied to all users', TRUE)
ON CONFLICT (name) DO NOTHING;

-- Give Everyone read access to all jobs in all namespaces by default
INSERT INTO permissions (role_id, action, effect, namespaces, job_patterns, denied_jobs)
SELECT id, 'job:read', 'allow', '["*"]', '["*"]', '[]'
FROM   roles WHERE name = 'Everyone'
ON CONFLICT DO NOTHING;
