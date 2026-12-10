CREATE TABLE "athletes" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"age" integer NOT NULL,
	"sex" text NOT NULL,
	"weight_kg" real NOT NULL,
	"height_cm" real NOT NULL,
	"experience_level" text NOT NULL,
	"running_experience_duration" text NOT NULL,
	"run_days_per_week" integer NOT NULL,
	"strength_days_per_week" integer NOT NULL,
	"preferred_run_days" jsonb NOT NULL,
	"preferred_strength_days" jsonb NOT NULL,
	"main_goal" text NOT NULL,
	"injury_history" text DEFAULT '',
	"max_hr_known" integer,
	"resting_hr_known" integer,
	"threshold_hr_known" integer,
	"subscription_start_date" timestamp DEFAULT now() NOT NULL,
	"subscription_end_date" timestamp NOT NULL,
	"subscription_status" text DEFAULT 'active' NOT NULL,
	"auto_renew" boolean DEFAULT false NOT NULL,
	"plan_unlocked" boolean DEFAULT false NOT NULL,
	"current_week" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coach_alerts" (
	"id" serial PRIMARY KEY NOT NULL,
	"athlete_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"severity" text NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"recommendation" text NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "three_km_tests" (
	"id" serial PRIMARY KEY NOT NULL,
	"athlete_id" integer NOT NULL,
	"test_type" text NOT NULL,
	"test_date" timestamp DEFAULT now() NOT NULL,
	"total_time_seconds" integer NOT NULL,
	"avg_pace_sec_per_km" real NOT NULL,
	"avg_speed_kmh" real NOT NULL,
	"avg_hr" integer,
	"max_hr" integer,
	"reference_pace_sec_per_km" real NOT NULL,
	"estimated_vdot" real NOT NULL,
	"notes" text DEFAULT '',
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weight_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"athlete_id" integer NOT NULL,
	"recorded_at" timestamp DEFAULT now() NOT NULL,
	"weight_kg" real NOT NULL,
	"notes" text DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE "workouts" (
	"id" serial PRIMARY KEY NOT NULL,
	"athlete_id" integer NOT NULL,
	"week_number" integer NOT NULL,
	"day_of_week" integer NOT NULL,
	"scheduled_date" text NOT NULL,
	"phase" text NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"subtitle" text DEFAULT '',
	"distance_km" real,
	"estimated_duration_min" integer NOT NULL,
	"target_pace_min_sec" integer,
	"target_pace_max_sec" integer,
	"target_hr_zone" text,
	"target_hr_min" integer,
	"target_hr_max" integer,
	"rest_intervals" text,
	"intervals_detail" jsonb,
	"strength_exercises" jsonb,
	"execution_guidance" text NOT NULL,
	"coach_objective" text NOT NULL,
	"planned_load" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"adjusted_by_coach" boolean DEFAULT false NOT NULL,
	"coach_adjustment_reason" text,
	"completed_at" timestamp,
	"actual_distance_km" real,
	"actual_duration_min" real,
	"actual_avg_pace_sec" real,
	"actual_avg_hr" integer,
	"actual_max_hr" integer,
	"perceived_effort" integer,
	"fatigue_level" integer,
	"pain_level" integer,
	"pain_location" text,
	"athlete_notes" text
);
--> statement-breakpoint
ALTER TABLE "coach_alerts" ADD CONSTRAINT "coach_alerts_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "three_km_tests" ADD CONSTRAINT "three_km_tests_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weight_logs" ADD CONSTRAINT "weight_logs_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "workouts" ADD CONSTRAINT "workouts_athlete_id_athletes_id_fk" FOREIGN KEY ("athlete_id") REFERENCES "public"."athletes"("id") ON DELETE cascade ON UPDATE no action;