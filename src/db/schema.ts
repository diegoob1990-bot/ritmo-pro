import {
  pgTable,
  serial,
  text,
  integer,
  real,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export interface IntervalBlock {
  reps: number;
  distanceMeters: number;
  targetPaceSecPerKm: number;
  targetPaceLabel: string;
  recovery: string;
  hrZone: string;
}

export interface StrengthExercisePrescription {
  id: string;
  name: string;
  category: "inferiores" | "core" | "superiores";
  muscleGroup: string;
  sets: number;
  reps: string;
  restSeconds: number;
  guidance: string;
  runningBenefit: string;
  imageUrl: string;
  alternatives?: string[];
}

export const athletes = pgTable("athletes", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  age: integer("age").notNull(),
  sex: text("sex").notNull(), // 'masculino' | 'feminino' | 'outro'
  weightKg: real("weight_kg").notNull(),
  heightCm: real("height_cm").notNull(),
  experienceLevel: text("experience_level").notNull(), // 'iniciante' | 'intermediario' | 'avancado'
  runningExperienceDuration: text("running_experience_duration").notNull(),
  runDaysPerWeek: integer("run_days_per_week").notNull(),
  strengthDaysPerWeek: integer("strength_days_per_week").notNull(),
  preferredRunDays: jsonb("preferred_run_days").$type<number[]>().notNull(),
  preferredStrengthDays: jsonb("preferred_strength_days").$type<number[]>().notNull(),
  mainGoal: text("main_goal").notNull(), // '5km' | '10km' | '21km' | '42km' | 'condicionamento' | 'comecar'
  injuryHistory: text("injury_history").default(""),
  maxHrKnown: integer("max_hr_known"),
  restingHrKnown: integer("resting_hr_known"),
  thresholdHrKnown: integer("threshold_hr_known"),
  subscriptionStartDate: timestamp("subscription_start_date").defaultNow().notNull(),
  subscriptionEndDate: timestamp("subscription_end_date").notNull(),
  subscriptionStatus: text("subscription_status").default("active").notNull(), // 'active' | 'expired' | 'cancelled'
  autoRenew: boolean("auto_renew").default(false).notNull(),
  planUnlocked: boolean("plan_unlocked").default(false).notNull(),
  currentWeek: integer("current_week").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});


export const authRateLimits = pgTable("auth_rate_limits", {
  keyHash: text("key_hash").primaryKey(),
  attempts: integer("attempts").default(0).notNull(),
  windowStartedAt: timestamp("window_started_at").defaultNow().notNull(),
  blockedUntil: timestamp("blocked_until"),
});


export const authSessions = pgTable("auth_sessions", {
  id: text("id").primaryKey(),
  subject: text("subject").notNull(),
  role: text("role").notNull(),
  athleteId: integer("athlete_id"),
  expiresAt: timestamp("expires_at").notNull(),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [index("auth_sessions_subject_idx").on(table.subject), index("auth_sessions_expires_idx").on(table.expiresAt)]);

export const authUsers = pgTable("auth_users", {
  id: serial("id").primaryKey(),
  role: text("role").notNull(), // 'coach' | 'athlete'
  athleteId: integer("athlete_id").references(() => athletes.id, { onDelete: "cascade" }),
  dateOfBirth: text("date_of_birth"), // YYYY-MM-DD; not unique because birthdays can coincide
  passwordHash: text("password_hash"),
  activationCodeHash: text("activation_code_hash"),
  activatedAt: timestamp("activated_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  uniqueIndex("auth_users_athlete_id_unique").on(table.athleteId).where(sql`${table.athleteId} IS NOT NULL`),
  index("auth_users_dob_idx").on(table.dateOfBirth),
]);

export const threeKmTests = pgTable("three_km_tests", {
  id: serial("id").primaryKey(),
  athleteId: integer("athlete_id")
    .notNull()
    .references(() => athletes.id, { onDelete: "cascade" }),
  testType: text("test_type").notNull(), // 'inicial' | 'reavaliacao'
  testDate: timestamp("test_date").defaultNow().notNull(),
  totalTimeSeconds: integer("total_time_seconds").notNull(),
  avgPaceSecPerKm: real("avg_pace_sec_per_km").notNull(),
  avgSpeedKmh: real("avg_speed_kmh").notNull(),
  avgHr: integer("avg_hr"),
  maxHr: integer("max_hr"),
  referencePaceSecPerKm: real("reference_pace_sec_per_km").notNull(),
  estimatedVdot: real("estimated_vdot").notNull(),
  notes: text("notes").default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const workouts = pgTable("workouts", {
  id: serial("id").primaryKey(),
  athleteId: integer("athlete_id")
    .notNull()
    .references(() => athletes.id, { onDelete: "cascade" }),
  weekNumber: integer("week_number").notNull(), // 1..24
  dayOfWeek: integer("day_of_week").notNull(), // 1=Seg .. 7=Dom
  scheduledDate: text("scheduled_date").notNull(), // YYYY-MM-DD
  phase: text("phase").notNull(), // 'base' | 'desenvolvimento' | 'consolidacao' | 'especifico' | 'polimento'
  category: text("category").notNull(), // 'regenerativo' | 'rodagem_leve' | 'longao' | 'ritmado' | 'intervalado' | 'musculacao' | 'descanso' | 'teste_3km'
  title: text("title").notNull(),
  subtitle: text("subtitle").default(""),
  distanceKm: real("distance_km"),
  estimatedDurationMin: integer("estimated_duration_min").notNull(),
  targetPaceMinSec: integer("target_pace_min_sec"),
  targetPaceMaxSec: integer("target_pace_max_sec"),
  targetHrZone: text("target_hr_zone"),
  targetHrMin: integer("target_hr_min"),
  targetHrMax: integer("target_hr_max"),
  restIntervals: text("rest_intervals"),
  intervalsDetail: jsonb("intervals_detail").$type<IntervalBlock[] | null>(),
  strengthExercises: jsonb("strength_exercises").$type<StrengthExercisePrescription[] | null>(),
  executionGuidance: text("execution_guidance").notNull(),
  coachObjective: text("coach_objective").notNull(),
  plannedLoad: integer("planned_load").default(0).notNull(),
  status: text("status").default("pending").notNull(), // 'completed' | 'pending' | 'skipped' | 'adjusted'
  adjustedByCoach: boolean("adjusted_by_coach").default(false).notNull(),
  coachAdjustmentReason: text("coach_adjustment_reason"),
  completedAt: timestamp("completed_at"),
  actualDistanceKm: real("actual_distance_km"),
  actualDurationMin: real("actual_duration_min"),
  actualAvgPaceSec: real("actual_avg_pace_sec"),
  actualAvgHr: integer("actual_avg_hr"),
  actualMaxHr: integer("actual_max_hr"),
  perceivedEffort: integer("perceived_effort"), // 1-10
  fatigueLevel: integer("fatigue_level"), // 1-5
  painLevel: integer("pain_level"), // 0-5
  painLocation: text("pain_location"),
  athleteNotes: text("athlete_notes"),
});

export const weightLogs = pgTable("weight_logs", {
  id: serial("id").primaryKey(),
  athleteId: integer("athlete_id")
    .notNull()
    .references(() => athletes.id, { onDelete: "cascade" }),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
  weightKg: real("weight_kg").notNull(),
  notes: text("notes").default(""),
});

export const coachAlerts = pgTable("coach_alerts", {
  id: serial("id").primaryKey(),
  athleteId: integer("athlete_id")
    .notNull()
    .references(() => athletes.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  severity: text("severity").notNull(), // 'info' | 'warning' | 'critical'
  title: text("title").notNull(),
  message: text("message").notNull(),
  recommendation: text("recommendation").notNull(),
  resolved: boolean("resolved").default(false).notNull(),
});

export type Athlete = typeof athletes.$inferSelect;
export type NewAthlete = typeof athletes.$inferInsert;
export type ThreeKmTest = typeof threeKmTests.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type WeightLog = typeof weightLogs.$inferSelect;
export type CoachAlert = typeof coachAlerts.$inferSelect;
