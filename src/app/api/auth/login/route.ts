import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { authUsers } from '@/db/schema';
import { createSessionToken, sessionCookie, verifyPassword } from '@/lib/auth';
import { isValidIsoDate } from '@/lib/validation';
import { checkRateLimit, clearRateLimit, getClientIp, recordRateLimitFailure } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  try {
    const limit = await checkRateLimit('login', getClientIp(req.headers));
    if (limit.blocked) return NextResponse.json({ error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' }, { status: 429 });
    const body = await req.json();
    const role = body.role === 'coach' ? 'coach' : 'athlete';
    const password = String(body.password ?? '');
    let session: { sub: string; role: 'coach' | 'athlete'; athleteId: number | null } | null = null;
    if (role === 'coach') {
      const login = String(body.login ?? '').trim();
      if (!process.env.COACH_LOGIN || !process.env.COACH_PASSWORD || login !== process.env.COACH_LOGIN || password !== process.env.COACH_PASSWORD) {
        await recordRateLimitFailure(limit.key);
        return NextResponse.json({ error: 'Credenciais inválidas.' }, { status: 401 });
      }
      session = { sub: 'coach', role: 'coach', athleteId: null };
    } else {
      const dob = String(body.dateOfBirth ?? '').trim();
      if (!isValidIsoDate(dob) || !password) return NextResponse.json({ error: 'Informe data de nascimento e senha.' }, { status: 400 });
      const candidates = await db.select().from(authUsers).where(and(eq(authUsers.dateOfBirth, dob), eq(authUsers.role, 'athlete')));
      let user: (typeof candidates)[number] | undefined;
      for (const candidate of candidates) {
        if (candidate.passwordHash && await verifyPassword(password, candidate.passwordHash)) { user = candidate; break; }
      }
      if (!user) { await recordRateLimitFailure(limit.key); return NextResponse.json({ error: 'Credenciais inválidas.' }, { status: 401 }); }
      session = { sub: String(user.id), role: 'athlete', athleteId: user.athleteId };
    }
    await clearRateLimit(limit.key);
    const response = NextResponse.json({ ok: true, role: session.role, athleteId: session.athleteId });
    response.cookies.set(sessionCookie, await createSessionToken(session), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14 });
    return response;
  } catch (error) {
    console.error('auth login:', error);
    return NextResponse.json({ error: 'Não foi possível entrar.' }, { status: 500 });
  }
}
