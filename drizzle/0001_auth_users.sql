CREATE TABLE IF NOT EXISTS "auth_users" (
  "id" serial PRIMARY KEY NOT NULL,
  "role" text NOT NULL,
  "athlete_id" integer REFERENCES "athletes"("id") ON DELETE CASCADE,
  "date_of_birth" text,
  "password_hash" text,
  "activation_code_hash" text,
  "activated_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "auth_users_athlete_id_unique" ON "auth_users" ("athlete_id") WHERE "athlete_id" IS NOT NULL;
CREATE INDEX IF NOT EXISTS "auth_users_dob_idx" ON "auth_users" ("date_of_birth");
