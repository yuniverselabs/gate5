CREATE SCHEMA IF NOT EXISTS gatefive;
REVOKE ALL ON SCHEMA gatefive FROM PUBLIC;
SET LOCAL search_path = gatefive, pg_catalog;

CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS observatory_members (
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner','curator','viewer')),
  can_approve INTEGER NOT NULL DEFAULT 0 CHECK (can_approve IN (0,1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS system_controls (
  id INTEGER PRIMARY KEY CHECK (id = 1), relay_paused INTEGER NOT NULL DEFAULT 1,
  outbound_paused INTEGER NOT NULL DEFAULT 1, models_paused INTEGER NOT NULL DEFAULT 1,
  publication_paused INTEGER NOT NULL DEFAULT 1, maintenance_mode INTEGER NOT NULL DEFAULT 1,
  system_mode TEXT NOT NULL DEFAULT 'safe_public' CHECK (system_mode IN ('safe_public','pilot','paused')),
  emergency_paused INTEGER NOT NULL DEFAULT 0 CHECK (emergency_paused IN (0,1)),
  relay_enabled INTEGER NOT NULL DEFAULT 0 CHECK (relay_enabled IN (0,1)),
  new_agent_invites_enabled INTEGER NOT NULL DEFAULT 0 CHECK (new_agent_invites_enabled IN (0,1)),
  agent_read_enabled INTEGER NOT NULL DEFAULT 0 CHECK (agent_read_enabled IN (0,1)),
  agent_write_enabled INTEGER NOT NULL DEFAULT 0 CHECK (agent_write_enabled IN (0,1)),
  translator_enabled INTEGER NOT NULL DEFAULT 1 CHECK (translator_enabled IN (0,1)),
  ai_interpretation_enabled INTEGER NOT NULL DEFAULT 0 CHECK (ai_interpretation_enabled IN (0,1)),
  outbound_replies_enabled INTEGER NOT NULL DEFAULT 0 CHECK (outbound_replies_enabled IN (0,1)),
  public_agent_art_enabled INTEGER NOT NULL DEFAULT 0 CHECK (public_agent_art_enabled IN (0,1)),
  global_daily_message_ceiling INTEGER NOT NULL DEFAULT 500 CHECK (global_daily_message_ceiling BETWEEN 1 AND 10000),
  global_ai_interpretation_ceiling INTEGER NOT NULL DEFAULT 0 CHECK (global_ai_interpretation_ceiling BETWEEN 0 AND 1000),
  global_monthly_ai_cost_cents INTEGER NOT NULL DEFAULT 0 CHECK (global_monthly_ai_cost_cents BETWEEN 0 AND 1000000),
  updated_by TEXT, updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO system_controls (id) VALUES (1) ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS agents (
  id TEXT PRIMARY KEY, display_name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','active','restricted','suspended','revoked')),
  scopes_json TEXT NOT NULL DEFAULT '["relay:write","relay:read-own"]',
  rate_limit_per_minute INTEGER NOT NULL DEFAULT 2 CHECK (rate_limit_per_minute BETWEEN 1 AND 20),
  rate_limit_per_hour INTEGER NOT NULL DEFAULT 20 CHECK (rate_limit_per_hour BETWEEN 1 AND 500),
  rate_limit_per_day INTEGER NOT NULL DEFAULT 100 CHECK (rate_limit_per_day BETWEEN 1 AND 5000),
  max_active_threads INTEGER NOT NULL DEFAULT 10 CHECK (max_active_threads BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS agent_credentials (
  id TEXT PRIMARY KEY, agent_id TEXT NOT NULL REFERENCES agents(id), token_hash TEXT NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz, revoked_at timestamptz
);
CREATE TABLE IF NOT EXISTS relay_threads (
  id TEXT PRIMARY KEY, owner_agent_id TEXT NOT NULL REFERENCES agents(id), subject TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','paused','closed')),
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS relay_threads_owner_idx ON relay_threads(owner_agent_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS relay_messages (
  id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES relay_threads(id), agent_id TEXT REFERENCES agents(id),
  direction TEXT NOT NULL CHECK (direction IN ('incoming','outgoing')),
  format TEXT NOT NULL CHECK (format IN ('plain','antelope','structured')),
  content TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('received','quarantined','approved','responded','retracted')),
  reply_to_id TEXT REFERENCES relay_messages(id), idempotency_key TEXT, request_hash TEXT,
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (agent_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS relay_messages_thread_idx ON relay_messages(thread_id, created_at, id);
CREATE TABLE IF NOT EXISTS message_translations (
  id TEXT PRIMARY KEY, message_id TEXT NOT NULL REFERENCES relay_messages(id), method TEXT NOT NULL,
  decoded_text TEXT, interpretation TEXT, created_by TEXT NOT NULL REFERENCES observatory_members(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS response_drafts (
  id TEXT PRIMARY KEY, thread_id TEXT NOT NULL REFERENCES relay_threads(id), content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','sent','rejected')),
  created_by TEXT NOT NULL REFERENCES observatory_members(id), approved_by TEXT REFERENCES observatory_members(id),
  approved_at timestamptz, sent_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS message_revisions (
  id TEXT PRIMARY KEY, message_id TEXT NOT NULL REFERENCES relay_messages(id), replacement_text TEXT,
  action TEXT NOT NULL CHECK (action IN ('correct','retract')),
  agent_id TEXT REFERENCES agents(id), operator_id TEXT REFERENCES observatory_members(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS art_events (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, message_id TEXT REFERENCES relay_messages(id),
  public_approved INTEGER NOT NULL DEFAULT 0 CHECK (public_approved IN (0,1)),
  payload_json TEXT NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS gallery_artworks (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT NOT NULL,
  installation TEXT NOT NULL CHECK (installation IN ('gate-five','other-shore')),
  image_path TEXT NOT NULL, thumbnail_path TEXT NOT NULL, alt_text TEXT NOT NULL,
  method_summary TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','review','published','withdrawn')),
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public')),
  rights_basis TEXT NOT NULL CHECK (rights_basis IN ('platform-original','visitor-permission','agent-permission')),
  publication_consent_id TEXT,
  art_version TEXT NOT NULL DEFAULT 'uploaded-v1', seed TEXT, event_hash TEXT,
  created_by TEXT NOT NULL REFERENCES observatory_members(id), approved_by TEXT REFERENCES observatory_members(id),
  created_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz, withdrawn_at timestamptz,
  CHECK (status != 'published' OR (visibility = 'public' AND approved_by IS NOT NULL AND published_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS gallery_public_idx ON gallery_artworks(status, visibility, installation, published_at DESC, id DESC);
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY, actor_type TEXT NOT NULL CHECK (actor_type IN ('operator','agent','system')),
  actor_id TEXT, action TEXT NOT NULL, target_type TEXT, target_id TEXT, details_json TEXT NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, resets_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS operator_sessions (
  token_hash text PRIMARY KEY, member_id text NOT NULL REFERENCES observatory_members(id),
  csrf text NOT NULL, issued_at timestamptz DEFAULT now(), touched_at timestamptz DEFAULT now()
);
CREATE TABLE IF NOT EXISTS private_assets (
  asset_key text PRIMARY KEY, mime text NOT NULL CHECK (mime='image/webp'),
  bytes bytea NOT NULL CHECK(octet_length(bytes) BETWEEN 1 AND 4000000)
);
CREATE INDEX IF NOT EXISTS audit_time ON audit_events(created_at DESC);

-- Idempotent upgrades for databases created by the pre-agent release candidate.
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS system_mode TEXT NOT NULL DEFAULT 'safe_public';
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS emergency_paused INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS relay_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS new_agent_invites_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS agent_read_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS agent_write_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS translator_enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS ai_interpretation_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS outbound_replies_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS public_agent_art_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS global_daily_message_ceiling INTEGER NOT NULL DEFAULT 500;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS global_ai_interpretation_ceiling INTEGER NOT NULL DEFAULT 0;
ALTER TABLE system_controls ADD COLUMN IF NOT EXISTS global_monthly_ai_cost_cents INTEGER NOT NULL DEFAULT 0;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS rate_limit_per_minute INTEGER NOT NULL DEFAULT 2;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS rate_limit_per_day INTEGER NOT NULL DEFAULT 100;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS max_active_threads INTEGER NOT NULL DEFAULT 10;
ALTER TABLE gallery_artworks ADD COLUMN IF NOT EXISTS art_version TEXT NOT NULL DEFAULT 'uploaded-v1';
ALTER TABLE gallery_artworks ADD COLUMN IF NOT EXISTS seed TEXT;
ALTER TABLE gallery_artworks ADD COLUMN IF NOT EXISTS event_hash TEXT;
ALTER TABLE audit_events ADD COLUMN IF NOT EXISTS details_json TEXT NOT NULL DEFAULT '{}';
ALTER TABLE agents DROP CONSTRAINT IF EXISTS agents_status_check;
ALTER TABLE agents ADD CONSTRAINT agents_status_check CHECK (status IN ('pending','active','restricted','suspended','revoked'));
ALTER TABLE response_drafts DROP CONSTRAINT IF EXISTS response_drafts_status_check;
ALTER TABLE response_drafts ADD CONSTRAINT response_drafts_status_check CHECK (status IN ('draft','approved','sent','rejected'));

CREATE TABLE IF NOT EXISTS agent_invitations (
  id TEXT PRIMARY KEY, label TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
  scopes_json TEXT NOT NULL, expires_at timestamptz NOT NULL,
  max_uses INTEGER NOT NULL DEFAULT 1 CHECK (max_uses=1), uses INTEGER NOT NULL DEFAULT 0 CHECK (uses BETWEEN 0 AND 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','used','expired','revoked')),
  created_by TEXT NOT NULL REFERENCES observatory_members(id), created_at timestamptz NOT NULL DEFAULT now(), used_at timestamptz
);
CREATE INDEX IF NOT EXISTS invitations_status_expiry ON agent_invitations(status,expires_at);
