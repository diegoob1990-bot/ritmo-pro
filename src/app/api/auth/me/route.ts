import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getAthletePlanAccess } from '@/lib/auth';
export async function GET(req: NextRequest) {
  const session = getSession(req);
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
  if (session.role === 'coach' || !session.athleteId) {
    return NextResponse.json({ authenticated: true, role: session.role, athleteId: session.athleteId, planExpired: false, planEndDate: null });
  }
  const access = await getAthletePlanAccess(session.athleteId);
  return NextResponse.json({
    authenticated: true,
    role: session.role,
    athleteId: session.athleteId,
    planExpired: !access.active,
    planEndDate: access.endDate,
  });
}
