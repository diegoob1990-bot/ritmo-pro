import { db } from "@/db";
import {
  athletes,
  threeKmTests,
  workouts,
  weightLogs,
  coachAlerts,
} from "@/db/schema";
import { count, eq } from "drizzle-orm";
import {
  analyzeThreeKmTest,
  generateTwelveWeekPlan,
} from "@/lib/coaching-engine";

export async function ensureSeeded() {
  const existing = await db.select({ value: count() }).from(athletes);
  if ((existing[0]?.value ?? 0) > 0) {
    return;
  }

  const now = new Date();
  const start28DaysAgo = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000);
  const endIn62Days = new Date(start28DaysAgo.getTime() + 90 * 24 * 60 * 60 * 1000);

  // 1. Active Demo Athlete: Lucas Andrade (Week 5 of 12, Karvonen HR zones, 10 km goal)
  const [lucas] = await db
    .insert(athletes)
    .values({
      fullName: "Lucas Andrade",
      age: 31,
      sex: "masculino",
      weightKg: 74.2,
      heightCm: 178,
      experienceLevel: "intermediario",
      runningExperienceDuration: "1_3_anos",
      runDaysPerWeek: 4,
      strengthDaysPerWeek: 3,
      preferredRunDays: [2, 3, 5, 7], // Ter, Qua, Sex, Dom
      preferredStrengthDays: [1, 3, 5], // Seg, Qua, Sex
      mainGoal: "10km",
      injuryHistory: "Leve desconforto anterior no joelho direito em 2024 (resolvido com fortalecimento).",
      maxHrKnown: 190,
      restingHrKnown: 54,
      thresholdHrKnown: 173,
      subscriptionStartDate: start28DaysAgo,
      subscriptionEndDate: endIn62Days,
      subscriptionStatus: "active",
      autoRenew: false,
      planUnlocked: true,
      currentWeek: 5,
    })
    .returning();

  const initialTestStats = analyzeThreeKmTest(13 * 60 + 48, lucas.experienceLevel); // 13:48 (4:36/km)
  const [lucasTest] = await db
    .insert(threeKmTests)
    .values({
      athleteId: lucas.id,
      testType: "inicial",
      testDate: start28DaysAgo,
      totalTimeSeconds: initialTestStats.totalTimeSeconds,
      avgPaceSecPerKm: initialTestStats.avgPaceSecPerKm,
      avgSpeedKmh: initialTestStats.avgSpeedKmh,
      avgHr: 176,
      maxHr: 188,
      referencePaceSecPerKm: initialTestStats.referencePaceSecPerKm,
      estimatedVdot: initialTestStats.estimatedVdot,
      notes: "Teste realizado na pista do parque com temperatura amena (20°C). Ritmo bem regular nos 3 km.",
    })
    .returning();

  const lucasPlan = generateTwelveWeekPlan(lucas, lucasTest, start28DaysAgo);

  // Mark weeks 1..4 workouts as realistically completed with telemetry
  const completedRows = lucasPlan.map((row) => {
    if (row.weekNumber <= 4) {
      if (row.category === "descanso") {
        return {
          ...row,
          status: "completed",
          completedAt: new Date(row.scheduledDate + "T18:00:00Z"),
        };
      }
      if (row.category === "musculacao") {
        return {
          ...row,
          status: "completed",
          completedAt: new Date(row.scheduledDate + "T19:00:00Z"),
          actualDurationMin: row.estimatedDurationMin,
          perceivedEffort: 6,
          fatigueLevel: 2,
          painLevel: 0,
          athleteNotes: "Sessão concluída com ótima técnica e controle excêntrico.",
        };
      }
      const targetAvgPace =
        row.targetPaceMinSec && row.targetPaceMaxSec
          ? Math.round((row.targetPaceMinSec + row.targetPaceMaxSec) / 2)
          : 330;
      // Progressive slight improvement across weeks 1..4
      const actualPace = Math.max(240, targetAvgPace - (row.weekNumber - 1) * 2);
      const actualDist = row.distanceKm ?? 5;
      const actualDur = Number(((actualDist * actualPace) / 60).toFixed(1));
      const actualHr =
        row.targetHrMin && row.targetHrMax
          ? Math.round((row.targetHrMin + row.targetHrMax) / 2)
          : 152;
      const isHard = row.category === "intervalado" || row.category === "ritmado";

      return {
        ...row,
        status: "completed",
        completedAt: new Date(row.scheduledDate + "T07:30:00Z"),
        actualDistanceKm: actualDist,
        actualDurationMin: actualDur,
        actualAvgPaceSec: actualPace,
        actualAvgHr: actualHr,
        actualMaxHr: actualHr + (isHard ? 13 : 8),
        perceivedEffort: isHard ? 7 : 5,
        fatigueLevel: row.weekNumber === 3 && isHard ? 3 : 2,
        painLevel: 0,
        athleteNotes:
          row.category === "longao"
            ? "Sensação ótima, controle de FC excelente do início ao fim."
            : isHard
            ? "Ritmo forte e sustentável dentro da faixa prescrita."
            : "Corrida leve muito confortável em Zona 2.",
      };
    }
    return row;
  });

  await db.insert(workouts).values(completedRows);

  // Weight logs over 4 weeks for Lucas
  await db.insert(weightLogs).values([
    {
      athleteId: lucas.id,
      recordedAt: new Date(now.getTime() - 28 * 86400000),
      weightKg: 75.8,
      notes: "Avaliação inicial",
    },
    {
      athleteId: lucas.id,
      recordedAt: new Date(now.getTime() - 21 * 86400000),
      weightKg: 75.3,
      notes: "Fim da semana 1",
    },
    {
      athleteId: lucas.id,
      recordedAt: new Date(now.getTime() - 14 * 86400000),
      weightKg: 74.9,
      notes: "Fim da semana 2",
    },
    {
      athleteId: lucas.id,
      recordedAt: new Date(now.getTime() - 7 * 86400000),
      weightKg: 74.5,
      notes: "Fim da semana 3",
    },
    {
      athleteId: lucas.id,
      recordedAt: now,
      weightKg: 74.2,
      notes: "Início da Fase 2 (Desenvolvimento)",
    },
  ]);

  await db.insert(coachAlerts).values({
    athleteId: lucas.id,
    severity: "info",
    title: "Fase 2 — Desenvolvimento Iniciada!",
    message:
      "Você completou 100% da Fase de Construção de Base (Semanas 1–4) com fadiga controlada e excelente aderência em Zona 2.",
    recommendation:
      "Nesta Semana 5 introduzimos séries de 800 m e aumento gradual do longão. Mantenha a musculação de estabilidade pélvica em dia.",
    resolved: false,
  });

  // 2. Second Demo Athlete: Marina Costa (Pending 3km Test! So evaluator can immediately experience the 3km test lock & Tanaka estimation)
  const marinaEnd = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const [marina] = await db
    .insert(athletes)
    .values({
      fullName: "Marina Costa",
      age: 28,
      sex: "feminino",
      weightKg: 61.5,
      heightCm: 165,
      experienceLevel: "iniciante",
      runningExperienceDuration: "3_12_meses",
      runDaysPerWeek: 3,
      strengthDaysPerWeek: 2,
      preferredRunDays: [2, 4, 7],
      preferredStrengthDays: [1, 5],
      mainGoal: "5km",
      injuryHistory: "Nenhuma lesão prévia relatada.",
      maxHrKnown: null,
      restingHrKnown: null,
      thresholdHrKnown: null,
      subscriptionStartDate: now,
      subscriptionEndDate: marinaEnd,
      subscriptionStatus: "active",
      autoRenew: false,
      planUnlocked: false, // Locked until initial 3km test!
      currentWeek: 1,
    })
    .returning();

  await db.insert(weightLogs).values({
    athleteId: marina.id,
    recordedAt: now,
    weightKg: 61.5,
    notes: "Peso inicial no cadastro",
  });
}

export async function getAthleteCompleteState(athleteId: number) {
  const [athlete] = await db.select().from(athletes).where(eq(athletes.id, athleteId));
  if (!athlete) return null;

  const tests = await db
    .select()
    .from(threeKmTests)
    .where(eq(threeKmTests.athleteId, athleteId));
  tests.sort((a, b) => new Date(a.testDate).getTime() - new Date(b.testDate).getTime());

  const athleteWorkouts = await db
    .select()
    .from(workouts)
    .where(eq(workouts.athleteId, athleteId));
  athleteWorkouts.sort((a, b) => {
    if (a.weekNumber !== b.weekNumber) return a.weekNumber - b.weekNumber;
    if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
    return a.id - b.id;
  });

  const weights = await db
    .select()
    .from(weightLogs)
    .where(eq(weightLogs.athleteId, athleteId));
  weights.sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime());

  const alerts = await db
    .select()
    .from(coachAlerts)
    .where(eq(coachAlerts.athleteId, athleteId));
  alerts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    athlete,
    tests,
    workouts: athleteWorkouts,
    weightLogs: weights,
    alerts,
  };
}
