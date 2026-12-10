import { NextRequest, NextResponse } from 'next/server';
import { getSession, revokeSession, sessionCookie } from '@/lib/auth';
export async function POST(req: NextRequest) {
  await revokeSession(getSession(req));
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookie, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  return response;
}
