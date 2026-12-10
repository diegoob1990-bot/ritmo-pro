import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { athletes, workouts } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getAthleteCompleteState } from "@/lib/seed";
import {
  calculateBmiAssessment,
  calculateHeartRateZones,
  calculateTrainingPaces,
  compareThreeKmTests,
  evaluateOverloadFromLogs,
  getSubscriptionSummary,
} from "@/lib/coaching-engine";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athleteId = Number(id);
    if (!Number.isInteger(athleteId) || athleteId <= 0) {
      return NextResponse.json({ error: "ID de aluno inválido." }, { status: 400 });
    }

    const state = await getAthleteCompleteState(athleteId);
    if (!state) {
      return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
    }

    const { athlete, tests, workouts: athleteWorkouts, weightLogs, alerts } = state;

    const hrProfile = calculateHeartRateZones(athlete);
    const bmiAssessment = calculateBmiAssessment(athlete.weightKg, athlete.heightCm);
    const subscription = getSubscriptionSummary(athlete);
    const overloadStatus = evaluateOverloadFromLogs(athleteWorkouts);

    const initialTest = tests[0] ?? null;
    const latestTest = tests.length > 0 ? tests[tests.length - 1] : null;

    const pacesProfile = latestTest
      ? calculateTrainingPaces(latestTest, athlete.experienceLevel, hrProfile)
      : null;

    const reevaluationComparison =
      initialTest && latestTest && tests.length >= 2
        ? compareThreeKmTests(initialTest, latestTest)
        : null;

    return NextResponse.json({
      athlete,
      tests,
      workouts: athleteWorkouts,
      weightLogs,
      alerts,
      hrProfile,
      pacesProfile,
      bmiAssessment,
      subscription,
      overloadStatus,
      reevaluationComparison,
    });
  } catch (error) {
    console.error("GET /api/athletes/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao carregar dados do aluno." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athleteId = Number(id);
    if (!Number.isInteger(athleteId) || athleteId <= 0) {
      return NextResponse.json({ error: "ID de aluno inválido." }, { status: 400 });
    }

    const [existing] = await db.select().from(athletes).where(eq(athletes.id, athleteId));
    if (!existing) {
      return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
    }

    const body = await req.json();
    const updatePayload: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (body.maxHrKnown !== undefined) {
      updatePayload.maxHrKnown =
        body.maxHrKnown === "" || body.maxHrKnown === null ? null : Number(body.maxHrKnown);
    }
    if (body.restingHrKnown !== undefined) {
      updatePayload.restingHrKnown =
        body.restingHrKnown === "" || body.restingHrKnown === null ? null : Number(body.restingHrKnown);
    }
    if (body.thresholdHrKnown !== undefined) {
      updatePayload.thresholdHrKnown =
        body.thresholdHrKnown === "" || body.thresholdHrKnown === null ? null : Number(body.thresholdHrKnown);
    }
    if (body.injuryHistory !== undefined) {
      updatePayload.injuryHistory = String(body.injuryHistory);
    }
    if (body.currentWeek !== undefined) {
      updatePayload.currentWeek = Math.max(1, Math.min(24, Number(body.currentWeek)));
    }
    if (body.autoRenew !== undefined) {
      updatePayload.autoRenew = Boolean(body.autoRenew);
    }

    // Transparent subscription actions (renew 90 days, simulate expiry preview, cancel auto-renew)
    if (body.subscriptionAction === "renew_90_days") {
      const now = new Date();
      const cycleDays = existing.mainGoal === "42km" ? 180 : 90;
      const end = new Date(now.getTime() + cycleDays * 24 * 60 * 60 * 1000);
      updatePayload.subscriptionStartDate = now;
      updatePayload.subscriptionEndDate = end;
      updatePayload.subscriptionStatus = "active";
    } else if (body.subscriptionAction === "simulate_expiring_soon") {
      const now = new Date();
      const cycleDays = existing.mainGoal === "42km" ? 180 : 90;
      const start = new Date(now.getTime() - (cycleDays - 8) * 24 * 60 * 60 * 1000);
      const end = new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000);
      updatePayload.subscriptionStartDate = start;
      updatePayload.subscriptionEndDate = end;
      updatePayload.subscriptionStatus = "active";
    } else if (body.subscriptionAction === "simulate_expired") {
      const now = new Date();
      const cycleDays = existing.mainGoal === "42km" ? 180 : 90;
      const start = new Date(now.getTime() - (cycleDays + 1) * 24 * 60 * 60 * 1000);
      const end = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
      updatePayload.subscriptionStartDate = start;
      updatePayload.subscriptionEndDate = end;
      updatePayload.subscriptionStatus = "expired";
    } else if (body.subscriptionAction === "restore_active") {
      const now = new Date();
      const start = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
      const cycleDays = existing.mainGoal === "42km" ? 180 : 90;
      const end = new Date(start.getTime() + cycleDays * 24 * 60 * 60 * 1000);
      updatePayload.subscriptionStartDate = start;
      updatePayload.subscriptionEndDate = end;
      updatePayload.subscriptionStatus = "active";
    }

    const [updated] = await db
      .update(athletes)
      .set(updatePayload)
      .where(eq(athletes.id, athleteId))
      .returning();

    // If HR inputs were updated, also update target HR ranges on remaining pending running workouts
    if (
      body.maxHrKnown !== undefined ||
      body.restingHrKnown !== undefined ||
      body.thresholdHrKnown !== undefined
    ) {
      const hrProfile = calculateHeartRateZones(updated);
      const pendingWorkouts = await db
        .select()
        .from(workouts)
        .where(and(eq(workouts.athleteId, athleteId), eq(workouts.status, "pending")));

      for (const w of pendingWorkouts) {
        if (w.category === "rodagem_leve") {
          await db
            .update(workouts)
            .set({ targetHrMin: hrProfile.zones[1].minBpm, targetHrMax: hrProfile.zones[1].maxBpm })
            .where(eq(workouts.id, w.id));
        } else if (w.category === "regenerativo") {
          await db
            .update(workouts)
            .set({
              targetHrMin: hrProfile.zones[0].minBpm,
              targetHrMax: Math.round((hrProfile.zones[1].minBpm + hrProfile.zones[1].maxBpm) / 2),
            })
            .where(eq(workouts.id, w.id));
        } else if (w.category === "longao") {
          await db
            .update(workouts)
            .set({
              targetHrMin: hrProfile.zones[1].minBpm,
              targetHrMax: Math.round((hrProfile.zones[2].minBpm + hrProfile.zones[2].maxBpm) / 2),
            })
            .where(eq(workouts.id, w.id));
        } else if (w.category === "ritmado") {
          await db
            .update(workouts)
            .set({ targetHrMin: hrProfile.zones[3].minBpm, targetHrMax: hrProfile.zones[3].maxBpm })
            .where(eq(workouts.id, w.id));
        } else if (w.category === "intervalado") {
          await db
            .update(workouts)
            .set({ targetHrMin: hrProfile.zones[3].maxBpm - 4, targetHrMax: hrProfile.zones[4].maxBpm })
            .where(eq(workouts.id, w.id));
        }
      }
    }

    return NextResponse.json({ athlete: updated });
  } catch (error) {
    console.error("PATCH /api/athletes/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar dados do aluno." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athleteId = Number(id);
    if (!Number.isInteger(athleteId) || athleteId <= 0) return NextResponse.json({ error: "ID de aluno inválido." }, { status: 400 });
    const [deleted] = await db.delete(athletes).where(eq(athletes.id, athleteId)).returning({ id: athletes.id });
    if (!deleted) return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true, deletedId: deleted.id });
  } catch (error) {
    console.error("DELETE /api/athletes/[id] error:", error);
    return NextResponse.json({ error: "Erro ao excluir aluno." }, { status: 500 });
  }
}
