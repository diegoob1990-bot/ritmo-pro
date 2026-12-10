import { createHmac } from 'node:crypto';
import { pool } from '@/db';

const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

let rateLimitTableReady: Promise<void> | null = null;
async function ensureRateLimitTable() {
  if (!rateLimitTableReady) rateLimitTableReady = pool.query(`CREATE TABLE IF NOT EXISTS auth_rate_limits (key_hash text PRIMARY KEY NOT NULL, attempts integer NOT NULL DEFAULT 0, window_started_at timestamp NOT NULL DEFAULT now(), blocked_until timestamp)`).then(() => undefined).catch((error) => { rateLimitTableReady = null; throw error; });
  await rateLimitTableReady;
}

function clientKey(endpoint: string, ip: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('AUTH_SECRET deve ter pelo menos 32 caracteres.');
  return createHmac('sha256', secret).update(`${endpoint}:${ip}`).digest('hex');
}

export function getClientIp(headers: Headers) {
  // Configure o proxy da hospedagem para sobrescrever estes cabeçalhos.
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || headers.get('x-real-ip') || 'unknown';
}

export async function checkRateLimit(endpoint: string, ip: string) {
  await ensureRateLimitTable();
  const key = clientKey(endpoint, ip);
  const result = await pool.query(
    `INSERT INTO auth_rate_limits (key_hash, attempts, window_started_at, blocked_until)
     VALUES ($1, 0, now(), NULL)
     ON CONFLICT (key_hash) DO UPDATE SET
       attempts = CASE WHEN auth_rate_limits.window_started_at < now() - ($2::int * interval '1 millisecond') THEN 0 ELSE auth_rate_limits.attempts END,
       window_started_at = CASE WHEN auth_rate_limits.window_started_at < now() - ($2::int * interval '1 millisecond') THEN now() ELSE auth_rate_limits.window_started_at END,
       blocked_until = CASE WHEN auth_rate_limits.blocked_until <= now() THEN NULL ELSE auth_rate_limits.blocked_until END
     RETURNING attempts, blocked_until`,
    [key, WINDOW_MS],
  );
  const row = result.rows[0] as { attempts: number; blocked_until: Date | null };
  return { key, blocked: Boolean(row.blocked_until && new Date(row.blocked_until).getTime() > Date.now()) };
}

export async function recordRateLimitFailure(key: string) {
  await pool.query(
    `UPDATE auth_rate_limits SET attempts = attempts + 1,
       blocked_until = CASE WHEN attempts + 1 >= $2 THEN now() + ($3::int * interval '1 millisecond') ELSE blocked_until END
     WHERE key_hash = $1`,
    [key, MAX_ATTEMPTS, BLOCK_MS],
  );
}

export async function clearRateLimit(key: string) {
  await pool.query('DELETE FROM auth_rate_limits WHERE key_hash = $1', [key]);
}
