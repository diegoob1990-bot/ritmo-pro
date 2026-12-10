-- Idempotent repair for databases where the auth runtime tables were not migrated.
CREATE TABLE IF NOT EXISTS auth_rate_limits (
  key_hash text PRIMARY KEY NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamp NOT NULL DEFAULT now(),
  blocked_until timestamp
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id text PRIMARY KEY NOT NULL,
  subject text NOT NULL,
  role text NOT NULL,
  athlete_id integer,
  expires_at timestamp NOT NULL,
  revoked_at timestamp,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS auth_sessions_subject_idx ON auth_sessions (subject);
CREATE INDEX IF NOT EXISTS auth_sessions_expires_idx ON auth_sessions (expires_at);
