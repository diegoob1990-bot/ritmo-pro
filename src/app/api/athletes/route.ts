import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { athletes, weightLogs } from "@/db/schema";
import { asc } from "drizzle-orm";
import { getDefaultDaysForAvailability } from "@/lib/coaching-engine";

export async function GET() {
  try {
    const list = await db.select().from(athletes).orderBy(asc(athletes.id));
    return NextResponse.json({ athletes: list });
  } catch (error) {
    console.error("GET /api/athletes error:", error);
    return NextResponse.json(
      { error: "Erro ao carregar lista de alunos." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const fullName = String(body.fullName ?? "").trim();
    const age = Number(body.age);
    const sex = String(body.sex ?? "outro");
    const weightKg = Number(body.weightKg);
    const heightCm = Number(body.heightCm);
    const experienceLevel = String(body.experienceLevel ?? "iniciante");
    const runningExperienceDuration = String(body.runningExperienceDuration ?? "menos_3_meses");
    const runDaysPerWeek = Math.max(2, Math.min(6, Number(body.runDaysPerWeek ?? 3)));
    const strengthDaysPerWeek = Math.max(0, Math.min(7, Number(body.strengthDaysPerWeek ?? 2)));
    const mainGoal = String(body.mainGoal ?? "5km");
    const injuryHistory = String(body.injuryHistory ?? "").trim();

    const maxHrKnown =
      body.maxHrKnown !== undefined && body.maxHrKnown !== null && body.maxHrKnown !== ""
        ? Number(body.maxHrKnown)
        : null;
    const restingHrKnown =
      body.restingHrKnown !== undefined && body.restingHrKnown !== null && body.restingHrKnown !== ""
        ? Number(body.restingHrKnown)
        : null;
    const thresholdHrKnown =
      body.thresholdHrKnown !== undefined && body.thresholdHrKnown !== null && body.thresholdHrKnown !== ""
        ? Number(body.thresholdHrKnown)
        : null;

    if (!fullName || fullName.length < 2) {
      return NextResponse.json({ error: "Informe o nome completo do aluno." }, { status: 400 });
    }
    if (!Number.isFinite(age) || age < 14 || age > 90) {
      return NextResponse.json({ error: "Idade inválida (14 a 90 anos)." }, { status: 400 });
    }
    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 250) {
      return NextResponse.json({ error: "Peso inválido." }, { status: 400 });
    }
    if (!Number.isFinite(heightCm) || heightCm < 120 || heightCm > 230) {
      return NextResponse.json({ error: "Altura inválida." }, { status: 400 });
    }
    if (!["masculino", "feminino", "outro"].includes(sex)) {
      return NextResponse.json({ error: "Selecione uma opção válida para sexo biológico." }, { status: 400 });
    }
    if (!["comecar", "condicionamento", "5km", "10km", "21km", "42km"].includes(mainGoal)) {
      return NextResponse.json({ error: "Objetivo de corrida inválido ou ainda não disponível." }, { status: 400 });
    }
    if (!Number.isInteger(runDaysPerWeek) || !Number.isInteger(strengthDaysPerWeek)) {
      return NextResponse.json({ error: "Disponibilidade semanal inválida." }, { status: 400 });
    }

    const defaults = getDefaultDaysForAvailability(runDaysPerWeek, strengthDaysPerWeek);
    const preferredRunDays: number[] =
      Array.isArray(body.preferredRunDays) && body.preferredRunDays.length === runDaysPerWeek
        ? body.preferredRunDays.map(Number)
        : defaults.runDaysList;
    const preferredStrengthDays: number[] = strengthDaysPerWeek === 0 ? [] :
      Array.isArray(body.preferredStrengthDays) && body.preferredStrengthDays.length === strengthDaysPerWeek
        ? body.preferredStrengthDays.map(Number)
        : defaults.strengthDaysList.slice(0, strengthDaysPerWeek);
    const validDays = (days: number[]) =>
      days.every((day) => Number.isInteger(day) && day >= 1 && day <= 7) && new Set(days).size === days.length;
    if (!validDays(preferredRunDays) || preferredRunDays.length !== runDaysPerWeek ||
        !validDays(preferredStrengthDays) || preferredStrengthDays.length !== strengthDaysPerWeek) {
      return NextResponse.json({ error: "Os dias escolhidos para corrida e musculação são inválidos." }, { status: 400 });
    }

    const now = new Date();
    const cycleDays = mainGoal === "42km" ? 180 : 90;
    const endDate = new Date(now.getTime() + cycleDays * 24 * 60 * 60 * 1000);

    const created = await db.transaction(async (tx) => {
      const [athlete] = await tx
        .insert(athletes)
        .values({
          fullName,
          age,
          sex,
          weightKg,
          heightCm,
          experienceLevel,
          runningExperienceDuration,
          runDaysPerWeek,
          strengthDaysPerWeek,
          preferredRunDays,
          preferredStrengthDays,
          mainGoal,
          injuryHistory,
          maxHrKnown,
          restingHrKnown,
          thresholdHrKnown,
          subscriptionStartDate: now,
          subscriptionEndDate: endDate,
          subscriptionStatus: "active",
          autoRenew: false,
          planUnlocked: false,
          currentWeek: 1,
        })
        .returning();

      await tx.insert(weightLogs).values({
        athleteId: athlete.id,
        recordedAt: now,
        weightKg,
        notes: "Peso inicial registrado na avaliação",
      });
      return athlete;
    });

    return NextResponse.json({ athlete: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/athletes error:", error);
    return NextResponse.json(
      { error: "Erro ao cadastrar aluno." },
      { status: 500 }
    );
  }
}
