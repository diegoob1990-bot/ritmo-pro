CREATE TABLE IF NOT EXISTS "auth_rate_limits" (
  "key_hash" text PRIMARY KEY NOT NULL,
  "attempts" integer DEFAULT 0 NOT NULL,
  "window_started_at" timestamp DEFAULT now() NOT NULL,
  "blocked_until" timestamp
);
