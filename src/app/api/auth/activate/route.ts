import { NextRequest, NextResponse } from 'next/server';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { authUsers } from '@/db/schema';
import { createSessionToken, hashPassword, sessionCookie } from '@/lib/auth';
import { createHash, timingSafeEqual } from 'node:crypto';
import { isValidIsoDate } from '@/lib/validation';
import { checkRateLimit, clearRateLimit, getClientIp, recordRateLimitFailure } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    const limit = await checkRateLimit('activate', getClientIp(req.headers));
    if (limit.blocked) return NextResponse.json({ error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }, { status: 429 });
    const { dateOfBirth, activationCode, password } = await req.json();
    const dob = String(dateOfBirth ?? '').trim();
    const code = String(activationCode ?? '').trim();
    const pass = String(password ?? '');
    if (!isValidIsoDate(dob) || code.length < 6 || pass.length < 10) return NextResponse.json({ error: 'Confira a data, o código e use uma senha com pelo menos 10 caracteres.' }, { status: 400 });
    const candidates = await db.select().from(authUsers).where(and(eq(authUsers.dateOfBirth, dob), eq(authUsers.role, 'athlete')));
    const incoming = createHash('sha256').update(code).digest();
    const user = candidates.find((candidate) => {
      if (candidate.passwordHash || !candidate.activationCodeHash) return false;
      const stored = Buffer.from(candidate.activationCodeHash, 'hex');
      return incoming.length === stored.length && timingSafeEqual(incoming, stored);
    });
    if (!user) { await recordRateLimitFailure(limit.key); return NextResponse.json({ error: 'Dados de ativação inválidos ou já utilizados.' }, { status: 400 }); }
    const [updated] = await db.update(authUsers).set({ passwordHash: await hashPassword(pass), activationCodeHash: null, activatedAt: new Date() }).where(and(eq(authUsers.id, user.id), eq(authUsers.activationCodeHash, user.activationCodeHash!), isNull(authUsers.passwordHash))).returning();
    if (!updated) { await recordRateLimitFailure(limit.key); return NextResponse.json({ error: 'Este código já foi utilizado.' }, { status: 409 }); }
    await clearRateLimit(limit.key);
    const response = NextResponse.json({ ok: true, role: 'athlete', athleteId: updated.athleteId });
    response.cookies.set(sessionCookie, await createSessionToken({ sub: String(updated.id), role: 'athlete', athleteId: updated.athleteId }), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14 });
    return response;
  } catch (error) { console.error('auth activate:', error); return NextResponse.json({ error: 'Não foi possível ativar a conta.' }, { status: 500 }); }
}
