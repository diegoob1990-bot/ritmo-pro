import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { athletes, weightLogs } from "@/db/schema";
import { asc } from "drizzle-orm";
import { ensureSeeded } from "@/lib/seed";
import { getDefaultDaysForAvailability } from "@/lib/coaching-engine";

export async function GET() {
  try {
    await ensureSeeded();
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
    const strengthDaysPerWeek = Math.max(2, Math.min(4, Number(body.strengthDaysPerWeek ?? 2)));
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

    const defaults = getDefaultDaysForAvailability(runDaysPerWeek, strengthDaysPerWeek);
    const preferredRunDays: number[] =
      Array.isArray(body.preferredRunDays) && body.preferredRunDays.length === runDaysPerWeek
        ? body.preferredRunDays.map(Number)
        : defaults.runDaysList;
    const preferredStrengthDays: number[] =
      Array.isArray(body.preferredStrengthDays) && body.preferredStrengthDays.length === strengthDaysPerWeek
        ? body.preferredStrengthDays.map(Number)
        : defaults.strengthDaysList;

    const now = new Date();
    const endDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const [created] = await db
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
        planUnlocked: false, // Must complete initial 3 km test first!
        currentWeek: 1,
      })
      .returning();

    await db.insert(weightLogs).values({
      athleteId: created.id,
      recordedAt: now,
      weightKg,
      notes: "Peso inicial registrado na avaliação",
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
