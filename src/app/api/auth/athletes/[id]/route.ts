import { createHash, randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, pool } from '@/db';
import { athletes, authUsers } from '@/db/schema';
import { getSession } from '@/lib/auth';
import { isValidIsoDate } from '@/lib/validation';

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = getSession(req);
  if (!session || session.role !== 'coach') return NextResponse.json({ error: 'Acesso restrito ao treinador.' }, { status: 403 });
  try {
    const { id } = await context.params;
    const athleteId = Number(id);
    if (!Number.isInteger(athleteId) || athleteId <= 0) return NextResponse.json({ error: 'ID inválido.' }, { status: 400 });
    const [athlete] = await db.select().from(athletes).where(eq(athletes.id, athleteId)).limit(1);
    if (!athlete) return NextResponse.json({ error: 'Aluno não encontrado.' }, { status: 404 });
    const body = await req.json();
    const dob = String(body.dateOfBirth ?? '').trim();
    if (!isValidIsoDate(dob)) return NextResponse.json({ error: 'Data de nascimento inválida.' }, { status: 400 });
    const code = randomBytes(5).toString('hex').toUpperCase();
    const activationCodeHash = createHash('sha256').update(code).digest('hex');
    const [existingAccess] = await db.select({ id: authUsers.id }).from(authUsers).where(eq(authUsers.athleteId, athleteId)).limit(1);
    if (existingAccess) {
      await db.update(authUsers).set({
        dateOfBirth: dob,
        passwordHash: null,
        activationCodeHash,
        activatedAt: null,
      }).where(eq(authUsers.id, existingAccess.id));
      await pool.query('UPDATE auth_sessions SET revoked_at = now() WHERE subject = $1 AND revoked_at IS NULL', [String(existingAccess.id)]);
    } else {
      await db.insert(authUsers).values({ role: 'athlete', athleteId, dateOfBirth: dob, activationCodeHash });
    }
    return NextResponse.json({ ok: true, activationCode: code, message: 'Código de uso único gerado. O aluno deverá criar uma nova senha no próximo acesso.' }, { status: 201 });
  } catch (error) { console.error('issue athlete activation:', error); return NextResponse.json({ error: 'Não foi possível gerar o acesso.' }, { status: 500 }); }
}
