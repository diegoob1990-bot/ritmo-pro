import { createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { pool } from '@/db';
import { promisify } from 'node:util';
import type { NextRequest } from 'next/server';

const scrypt = promisify(scryptCallback);
export type AppRole = 'coach' | 'athlete';
export type AppSession = { sub: string; role: AppRole; athleteId: number | null; exp: number; sid: string };
const COOKIE = 'ritmopro_session';
const secret = () => process.env.AUTH_SECRET;

let authSessionsTableReady: Promise<void> | null = null;
async function ensureAuthSessionsTable() {
  if (!authSessionsTableReady) authSessionsTableReady = pool.query(`CREATE TABLE IF NOT EXISTS auth_sessions (id text PRIMARY KEY NOT NULL, subject text NOT NULL, role text NOT NULL, athlete_id integer, expires_at timestamp NOT NULL, revoked_at timestamp, created_at timestamp NOT NULL DEFAULT now())`).then(async () => { await pool.query('CREATE INDEX IF NOT EXISTS auth_sessions_subject_idx ON auth_sessions (subject)'); await pool.query('CREATE INDEX IF NOT EXISTS auth_sessions_expires_idx ON auth_sessions (expires_at)'); }).then(() => undefined).catch((error) => { authSessionsTableReady = null; throw error; });
  await authSessionsTableReady;
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  if (!/^[a-f0-9]{32}$/i.test(salt) || !/^[a-f0-9]{128}$/i.test(hex)) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
function sign(value: string) {
  if (!secret() || secret()!.length < 32) throw new Error('AUTH_SECRET deve ter pelo menos 32 caracteres.');
  return createHmac('sha256', secret()!).update(value).digest('base64url');
}
export async function createSessionToken(session: Omit<AppSession, 'exp' | 'sid'>) {
  await ensureAuthSessionsTable();
  const sid = randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 24 * 14 * 1000);
  await pool.query(
    `INSERT INTO auth_sessions (id, subject, role, athlete_id, expires_at) VALUES ($1, $2, $3, $4, $5)`,
    [sid, session.sub, session.role, session.athleteId, expiresAt],
  );
  const payload = Buffer.from(JSON.stringify({ ...session, sid, exp: Math.floor(expiresAt.getTime() / 1000) })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
export async function isSessionActive(session: AppSession) {
  await ensureAuthSessionsTable();
  const result = await pool.query(
    `SELECT 1 FROM auth_sessions WHERE id = $1 AND subject = $2 AND role = $3 AND revoked_at IS NULL AND expires_at > now() LIMIT 1`,
    [session.sid, session.sub, session.role],
  );
  return (result.rowCount ?? 0) > 0;
}
export async function revokeSession(session: AppSession | null) {
  if (!session?.sid) return;
  await ensureAuthSessionsTable();
  await pool.query(`UPDATE auth_sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL`, [session.sid]);
}
export function readSessionToken(token?: string | null): AppSession | null {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  try {
    const expected = Buffer.from(sign(payload));
    const actual = Buffer.from(signature);
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as AppSession;
    if (!data || typeof data.sid !== 'string' || !/^[0-9a-f-]{36}$/i.test(data.sid) || typeof data.sub !== 'string' || !data.sub || !['coach', 'athlete'].includes(data.role) || !Number.isFinite(data.exp) || data.exp <= Date.now() / 1000) return null;
    if (data.role === 'coach' && data.athleteId !== null) return null;
    if (data.role === 'athlete' && (!Number.isInteger(data.athleteId) || !data.athleteId || !/^\d+$/.test(data.sub))) return null;
    return data;
  } catch { return null; }
}
export function getSession(req: NextRequest) { return readSessionToken(req.cookies.get(COOKIE)?.value); }
export const sessionCookie = COOKIE;


export async function getAthletePlanAccess(athleteId: number) {
  const result = await pool.query(
    `SELECT subscription_status, subscription_end_date FROM athletes WHERE id = $1 LIMIT 1`,
    [athleteId],
  );
  const row = result.rows[0] as { subscription_status: string; subscription_end_date: Date | string } | undefined;
  if (!row) return { exists: false, active: false, endDate: null as string | null };
  const end = new Date(row.subscription_end_date);
  const active = row.subscription_status === 'active' && Number.isFinite(end.getTime()) && end.getTime() > Date.now();
  return { exists: true, active, endDate: Number.isFinite(end.getTime()) ? end.toISOString() : null };
}
