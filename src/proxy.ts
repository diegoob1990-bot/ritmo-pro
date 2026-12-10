import { NextRequest, NextResponse } from 'next/server';
import { readSessionToken, sessionCookie, isSessionActive, getAthletePlanAccess } from '@/lib/auth';

const publicApi = ['/api/auth/login', '/api/auth/activate', '/api/health'];
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // Mutating API requests must originate from the same site. SameSite cookies
  // are an additional layer, not a substitute for an Origin check.
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const origin = req.headers.get('origin');
    if (origin) {
      try {
        if (new URL(origin).host !== req.nextUrl.host) {
          return NextResponse.json({ error: 'Origem da solicitação não permitida.' }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: 'Origem da solicitação inválida.' }, { status: 403 });
      }
    }
  }
  if (publicApi.includes(path)) return NextResponse.next();
  const session = readSessionToken(req.cookies.get(sessionCookie)?.value);
  if (!session || !(await isSessionActive(session))) return NextResponse.json({ error: 'Sessão inválida ou encerrada. Entre novamente.' }, { status: 401 });
  // O aluno mantém apenas a consulta de status e o logout após o fim do ciclo.
  // Treinos, avaliações e demais dados ficam bloqueados no servidor, não só na interface.
  if (session.role === 'athlete' && session.athleteId) {
    const access = await getAthletePlanAccess(session.athleteId);
    const allowedAfterExpiry = path === '/api/auth/me' || path === '/api/auth/logout';
    if ((!access.exists || !access.active) && !allowedAfterExpiry) {
      return NextResponse.json({ code: 'PLAN_EXPIRED', error: 'Seu período de acesso terminou. Fale com seu treinador para renovar.' }, { status: 403 });
    }
  }
  if (path === '/api/athletes' && req.method === 'GET' && session.role !== 'coach') return NextResponse.json({ error: 'Acesso restrito ao treinador.' }, { status: 403 });
  if (path === '/api/athletes' && req.method === 'POST' && session.role !== 'coach') return NextResponse.json({ error: 'Acesso restrito ao treinador.' }, { status: 403 });
  const athleteMatch = path.match(/^\/api\/athletes\/(\d+)(?:\/|$)/);
  if (athleteMatch && session.role === 'athlete' && Number(athleteMatch[1]) !== session.athleteId) return NextResponse.json({ error: 'Você só pode acessar seus próprios dados.' }, { status: 403 });
  if (athleteMatch && path === `/api/athletes/${athleteMatch[1]}` && req.method !== 'GET' && session.role !== 'coach') return NextResponse.json({ error: 'Somente o treinador pode alterar o cadastro.' }, { status: 403 });
  if ((path.startsWith('/api/alerts/') || path.startsWith('/api/auth/athletes/')) && session.role !== 'coach') return NextResponse.json({ error: 'Acesso restrito ao treinador.' }, { status: 403 });
  return NextResponse.next();
}
export const config = { matcher: ['/api/:path*'] };
