import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { coachAlerts } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const alertId = Number(id);
    if (!Number.isInteger(alertId) || alertId <= 0) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const [updated] = await db
      .update(coachAlerts)
      .set({ resolved: true })
      .where(eq(coachAlerts.id, alertId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Alerta não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ alert: updated });
  } catch (error) {
    console.error("PATCH /api/alerts/[id] error:", error);
    return NextResponse.json(
      { error: "Erro ao atualizar alerta." },
      { status: 500 }
    );
  }
}
