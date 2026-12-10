import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { athletes, coachAlerts, workouts } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import {
  evaluateOverloadFromLogs,
  formatPace,
} from "@/lib/coaching-engine";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const workoutId = Number(id);
    if (!Number.isInteger(workoutId) || workoutId <= 0) {
      return NextResponse.json({ error: "ID de treino inválido." }, { status: 400 });
    }

    const [existing] = await db.select().from(workouts).where(eq(workouts.id, workoutId));
    if (!existing) {
      return NextResponse.json({ error: "Treino não encontrado." }, { status: 404 });
    }
    const session = getSession(req);
    if (!session || (session.role === "athlete" && session.athleteId !== existing.athleteId)) {
      return NextResponse.json({ error: "Você não tem permissão para alterar este treino." }, { status: 403 });
    }

    const body = await req.json();
    const status = session.role === "athlete" ? "completed" : String(body.status ?? "completed");
    if (status !== "completed" && status !== "pending") {
      return NextResponse.json({ error: "Status de treino inválido." }, { status: 400 });
    }

    if (status === "pending") {
      const [reset] = await db
        .update(workouts)
        .set({
          status: "pending",
          completedAt: null,
          actualDistanceKm: null,
          actualDurationMin: null,
          actualAvgPaceSec: null,
          actualAvgHr: null,
          actualMaxHr: null,
          perceivedEffort: null,
          fatigueLevel: null,
          painLevel: null,
          painLocation: null,
          athleteNotes: null,
        })
        .where(eq(workouts.id, workoutId))
        .returning();
      return NextResponse.json({ workout: reset, coachAdjustment: null });
    }

    const actualDistanceKm =
      body.actualDistanceKm !== undefined && body.actualDistanceKm !== "" && body.actualDistanceKm !== null
        ? Number(body.actualDistanceKm)
        : existing.distanceKm;

    const actualDurationMin =
      body.actualDurationMin !== undefined && body.actualDurationMin !== "" && body.actualDurationMin !== null
        ? Number(body.actualDurationMin)
        : existing.estimatedDurationMin;

    let actualAvgPaceSec: number | null = null;
    if (body.actualAvgPaceSec !== undefined && body.actualAvgPaceSec !== "" && body.actualAvgPaceSec !== null) {
      actualAvgPaceSec = Number(body.actualAvgPaceSec);
    } else if (actualDistanceKm && actualDistanceKm > 0 && actualDurationMin && actualDurationMin > 0) {
      actualAvgPaceSec = Math.round((actualDurationMin * 60) / actualDistanceKm);
    }

    const actualAvgHr =
      body.actualAvgHr !== undefined && body.actualAvgHr !== "" && body.actualAvgHr !== null
        ? Number(body.actualAvgHr)
        : null;
    const actualMaxHr =
      body.actualMaxHr !== undefined && body.actualMaxHr !== "" && body.actualMaxHr !== null
        ? Number(body.actualMaxHr)
        : null;
    const perceivedEffort =
      body.perceivedEffort !== undefined && body.perceivedEffort !== null
        ? Math.max(1, Math.min(10, Number(body.perceivedEffort)))
        : 6;
    const fatigueLevel =
      body.fatigueLevel !== undefined && body.fatigueLevel !== null
        ? Math.max(1, Math.min(5, Number(body.fatigueLevel)))
        : 2;
    const painLevel =
      body.painLevel !== undefined && body.painLevel !== null
        ? Math.max(0, Math.min(5, Number(body.painLevel)))
        : 0;
    const painLocation = String(body.painLocation ?? "").trim();
    const athleteNotes = String(body.athleteNotes ?? "").trim();

    const [updated] = await db
      .update(workouts)
      .set({
        status,
        completedAt: status === "completed" ? new Date() : null,
        actualDistanceKm,
        actualDurationMin,
        actualAvgPaceSec,
        actualAvgHr,
        actualMaxHr,
        perceivedEffort,
        fatigueLevel,
        painLevel,
        painLocation: painLocation || null,
        athleteNotes: athleteNotes || null,
      })
      .where(eq(workouts.id, workoutId))
      .returning();

    // Advance athlete's currentWeek if this workout's week is ahead
    const [athlete] = await db.select().from(athletes).where(eq(athletes.id, existing.athleteId));
    if (athlete && existing.weekNumber > athlete.currentWeek) {
      await db
        .update(athletes)
        .set({ currentWeek: existing.weekNumber, updatedAt: new Date() })
        .where(eq(athletes.id, athlete.id));
    }

    // Run Virtual Coach Intelligence: evaluate fatigue/pain/overload and adjust next intense session responsibly
    const allWorkouts = await db
      .select()
      .from(workouts)
      .where(eq(workouts.athleteId, existing.athleteId));

    allWorkouts.sort((a, b) => {
      if (a.weekNumber !== b.weekNumber) return a.weekNumber - b.weekNumber;
      if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
      return a.id - b.id;
    });

    const evaluation = evaluateOverloadFromLogs(allWorkouts, {
      fatigueLevel,
      painLevel,
      painLocation,
      perceivedEffort,
    });

    let coachAdjustment: { adjustedWorkoutId: number; title: string; reason: string } | null = null;

    if (evaluation.shouldAdjustNextWorkout) {
      // Find the next pending intense running workout (intervalado, ritmado, or longao)
      const nextIntense = allWorkouts.find(
        (w) =>
          w.status === "pending" &&
          (w.weekNumber > existing.weekNumber ||
            (w.weekNumber === existing.weekNumber && w.dayOfWeek > existing.dayOfWeek)) &&
          (w.category === "intervalado" || w.category === "ritmado" || w.category === "longao") &&
          !w.adjustedByCoach
      );

      if (nextIntense) {
        const reducedDist = nextIntense.distanceKm
          ? Math.max(3, Math.round(nextIntense.distanceKm * 0.72 * 2) / 2)
          : 4;
        const gentlerMin = (nextIntense.targetPaceMaxSec ?? 340) + 20;
        const gentlerMax = gentlerMin + 25;
        const reason =
          painLevel >= 3
            ? `Ajuste protetivo automático devido à dor relatada (${painLevel}/5${
                painLocation ? ` — ${painLocation}` : ""
              }) no treino anterior.`
            : `Ajuste responsável de carga devido à fadiga elevada (${fatigueLevel}/5) e esforço acumulado.`;

        await db
          .update(workouts)
          .set({
            category: "regenerativo",
            title: `Regenerativo Adaptado — ${reducedDist} km`,
            subtitle: `Original: ${nextIntense.title} (suavizado pelo Treinador Virtual)`,
            distanceKm: reducedDist,
            estimatedDurationMin: Math.round((reducedDist * ((gentlerMin + gentlerMax) / 2)) / 60),
            targetPaceMinSec: gentlerMin,
            targetPaceMaxSec: gentlerMax,
            targetHrZone: "Z1 – Z2 baixa",
            restIntervals: "Ritmo solto e confortável",
            intervalsDetail: null,
            adjustedByCoach: true,
            coachAdjustmentReason: reason,
            executionGuidance: `Sessão adaptada pelo Treinador Virtual para proteger sua recuperação: corra leve entre ${formatPace(
              gentlerMin
            )} e ${formatPace(
              gentlerMax
            )}, sem forçar ritmo. Se houver qualquer dor aguda, substitua por repouso.`,
            plannedLoad: Math.round(nextIntense.plannedLoad * 0.55),
          })
          .where(eq(workouts.id, nextIntense.id));

        coachAdjustment = {
          adjustedWorkoutId: nextIntense.id,
          title: `Regenerativo Adaptado — ${reducedDist} km`,
          reason,
        };
      }

      await db.insert(coachAlerts).values({
        athleteId: existing.athleteId,
        severity: evaluation.severity,
        title: evaluation.title,
        message: evaluation.message,
        recommendation: coachAdjustment
          ? `${evaluation.recommendation} Próximo treino ajustado: "${coachAdjustment.title}".`
          : evaluation.recommendation,
        resolved: false,
      });
    }

    return NextResponse.json({
      workout: updated,
      overloadEvaluation: evaluation,
      coachAdjustment,
    });
  } catch (error) {
    console.error("PATCH /api/workouts/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao registrar treino." },
      { status: 500 }
    );
  }
}
