import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { athletes, weightLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const athleteId = Number(id);
    if (!Number.isInteger(athleteId) || athleteId <= 0) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const body = await req.json();
    const weightKg = Number(body.weightKg);
    const notes = String(body.notes ?? "").trim();

    if (!Number.isFinite(weightKg) || weightKg < 30 || weightKg > 250) {
      return NextResponse.json({ error: "Peso inválido." }, { status: 400 });
    }

    const [log] = await db
      .insert(weightLogs)
      .values({
        athleteId,
        recordedAt: new Date(),
        weightKg,
        notes: notes || "Atualização periódica de peso",
      })
      .returning();

    await db
      .update(athletes)
      .set({ weightKg, updatedAt: new Date() })
      .where(eq(athletes.id, athleteId));

    return NextResponse.json({ weightLog: log }, { status: 201 });
  } catch (error) {
    console.error("POST /api/athletes/[id]/weight error:", error);
    return NextResponse.json(
      { error: "Erro ao registrar peso." },
      { status: 500 }
    );
  }
}
