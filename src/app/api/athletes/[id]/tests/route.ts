import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { athletes, coachAlerts, threeKmTests, workouts } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import {
  analyzeThreeKmTest,
  calculateHeartRateZones,
  calculateTrainingPaces,
  compareThreeKmTests,
  formatPace,
  formatTimeMMSS,
  generateTrainingPlan,
} from "@/lib/coaching-engine";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athleteId = Number(id);
    if (!Number.isInteger(athleteId) || athleteId <= 0) {
      return NextResponse.json({ error: "ID de aluno inválido." }, { status: 400 });
    }

    const [athlete] = await db.select().from(athletes).where(eq(athletes.id, athleteId));
    if (!athlete) {
      return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
    }

    const body = await req.json();
    const totalTimeSeconds = Math.round(Number(body.totalTimeSeconds));
    const avgHr =
      body.avgHr !== undefined && body.avgHr !== null && body.avgHr !== ""
        ? Number(body.avgHr)
        : null;
    const maxHr =
      body.maxHr !== undefined && body.maxHr !== null && body.maxHr !== ""
        ? Number(body.maxHr)
        : null;
    const notes = String(body.notes ?? "").trim();

    if (!Number.isFinite(totalTimeSeconds) || totalTimeSeconds < 420 || totalTimeSeconds > 2700) {
      return NextResponse.json(
        { error: "Tempo total do teste de 3 km inválido (informe entre 07:00 e 45:00)." },
        { status: 400 }
      );
    }

    const existingTests = await db
      .select()
      .from(threeKmTests)
      .where(eq(threeKmTests.athleteId, athleteId));
    existingTests.sort((a, b) => new Date(a.testDate).getTime() - new Date(b.testDate).getTime());

    const isInitial = existingTests.length === 0 || !athlete.planUnlocked;
    const testType = isInitial ? "inicial" : "reavaliacao";

    const analysis = analyzeThreeKmTest(totalTimeSeconds, athlete.experienceLevel);

    const [createdTest] = await db
      .insert(threeKmTests)
      .values({
        athleteId,
        testType,
        testDate: new Date(),
        totalTimeSeconds: analysis.totalTimeSeconds,
        avgPaceSecPerKm: analysis.avgPaceSecPerKm,
        avgSpeedKmh: analysis.avgSpeedKmh,
        avgHr,
        maxHr,
        referencePaceSecPerKm: analysis.referencePaceSecPerKm,
        estimatedVdot: analysis.estimatedVdot,
        notes,
      })
      .returning();

    if (isInitial) {
      // Unlock plan and generate the cycle selected for this athlete (12 or 24 weeks).
      await db.delete(workouts).where(eq(workouts.athleteId, athleteId));

      const planRows = generateTrainingPlan(athlete, createdTest, new Date());
      await db.insert(workouts).values(planRows);

      await db
        .update(athletes)
        .set({
          planUnlocked: true,
          currentWeek: 1,
          updatedAt: new Date(),
        })
        .where(eq(athletes.id, athleteId));

      await db.insert(coachAlerts).values({
        athleteId,
        severity: "info",
        title: "Planejamento de Treinamento Liberado!",
        message: `Teste inicial de 3 km registrado em ${formatTimeMMSS(
          createdTest.totalTimeSeconds
        )} (${formatPace(createdTest.avgPaceSecPerKm)} • ${
          createdTest.avgSpeedKmh
        } km/h). Seus ritmos e planilha de corrida + musculação foram calculados individualmente.`,
        recommendation:
          "Comece respeitando a Zona 2 na Fase 1 (Construção de Base). Registre como se sente ao concluir cada sessão para que eu ajuste a carga caso necessário.",
        resolved: false,
      });

      return NextResponse.json(
        {
          test: createdTest,
          planGenerated: true,
          cycleWeeks: athlete.mainGoal === "42km" ? 24 : 12,
          workoutsCount: planRows.length,
        },
        { status: 201 }
      );
    }

    // Reevaluation: compare against initial test and recalculate pending running workouts
    const initialTest = existingTests[0];
    const comparison = compareThreeKmTests(initialTest, createdTest);

    const hrProfile = calculateHeartRateZones(athlete);
    const newPaces = calculateTrainingPaces(createdTest, athlete.experienceLevel, hrProfile);

    const regen = newPaces.basePaces.find((p) => p.key === "regenerativo")!;
    const easy = newPaces.basePaces.find((p) => p.key === "rodagem_leve")!;
    const longP = newPaces.basePaces.find((p) => p.key === "longao")!;
    const tempo = newPaces.basePaces.find((p) => p.key === "ritmado")!;

    const pendingWorkouts = await db
      .select()
      .from(workouts)
      .where(and(eq(workouts.athleteId, athleteId), eq(workouts.status, "pending")));

    for (const w of pendingWorkouts) {
      if (w.category === "regenerativo") {
        await db
          .update(workouts)
          .set({ targetPaceMinSec: regen.paceMinSec, targetPaceMaxSec: regen.paceMaxSec })
          .where(eq(workouts.id, w.id));
      } else if (w.category === "rodagem_leve") {
        await db
          .update(workouts)
          .set({ targetPaceMinSec: easy.paceMinSec, targetPaceMaxSec: easy.paceMaxSec })
          .where(eq(workouts.id, w.id));
      } else if (w.category === "longao") {
        await db
          .update(workouts)
          .set({ targetPaceMinSec: longP.paceMinSec, targetPaceMaxSec: longP.paceMaxSec })
          .where(eq(workouts.id, w.id));
      } else if (w.category === "ritmado") {
        await db
          .update(workouts)
          .set({ targetPaceMinSec: tempo.paceMinSec, targetPaceMaxSec: tempo.paceMaxSec })
          .where(eq(workouts.id, w.id));
      } else if (w.category === "intervalado" && w.intervalsDetail && w.intervalsDetail.length > 0) {
        const block = w.intervalsDetail[0];
        const matched = newPaces.intervals.find((i) => i.distanceMeters === block.distanceMeters);
        if (matched) {
          await db
            .update(workouts)
            .set({
              targetPaceMinSec: matched.paceSecPerKm - 4,
              targetPaceMaxSec: matched.paceSecPerKm + 4,
              subtitle: `Pace-alvo ${matched.paceLabel} • Parcial ${matched.splitTimeLabel}`,
              intervalsDetail: [
                {
                  ...block,
                  targetPaceSecPerKm: matched.paceSecPerKm,
                  targetPaceLabel: matched.paceLabel,
                },
              ],
            })
            .where(eq(workouts.id, w.id));
        }
      }
    }

    await db.insert(coachAlerts).values({
      athleteId,
      severity: "info",
      title: comparison.improved
        ? "Reavaliação Concluída — Evolução Comprovada!"
        : "Reavaliação de 3 km Registrada",
      message: comparison.improvements.join(" "),
      recommendation:
        "Todos os seus ritmos de corrida e os próximos treinos pendentes foram recalculados com base no novo desempenho.",
      resolved: false,
    });

    return NextResponse.json(
      {
        test: createdTest,
        comparison,
        recalculatedPendingCount: pendingWorkouts.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/athletes/[id]/tests error:", error);
    return NextResponse.json(
      { error: "Erro ao registrar teste de 3 km." },
      { status: 500 }
    );
  }
}
