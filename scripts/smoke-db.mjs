import pg from 'pg';
import { randomUUID } from 'node:crypto';

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error('Defina TEST_DATABASE_URL apontando para um banco de HOMOLOGAÇÃO descartável. DATABASE_URL de produção não é aceito.');
  process.exit(2);
}
if (url === process.env.DATABASE_URL) {
  console.error('Por segurança, TEST_DATABASE_URL não pode ser igual a DATABASE_URL.');
  process.exit(2);
}
const pool = new pg.Pool({ connectionString: url, max: 1, ssl: url.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const required = ['auth_users', 'auth_rate_limits', 'auth_sessions'];
  const found = await client.query(`SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name = ANY($1::text[])`, [required]);
  const names = new Set(found.rows.map(r => r.table_name));
  const missing = required.filter(n => !names.has(n));
  if (missing.length) throw new Error(`Migrações ausentes: ${missing.join(', ')}. Aplique 0001, 0002 e 0003 no banco de homologação.`);

  const sid = randomUUID();
  await client.query(`INSERT INTO auth_sessions (id, subject, role, athlete_id, expires_at) VALUES ($1, 'smoke-test', 'coach', NULL, now() + interval '10 minutes')`, [sid]);
  const active = await client.query(`SELECT 1 FROM auth_sessions WHERE id=$1 AND revoked_at IS NULL AND expires_at > now()`, [sid]);
  if (active.rowCount !== 1) throw new Error('Sessão de teste não foi criada.');
  await client.query(`UPDATE auth_sessions SET revoked_at=now() WHERE id=$1`, [sid]);
  const revoked = await client.query(`SELECT 1 FROM auth_sessions WHERE id=$1 AND revoked_at IS NULL`, [sid]);
  if (revoked.rowCount !== 0) throw new Error('Revogação de sessão falhou.');

  const key = `smoke-${sid}`;
  await client.query(`INSERT INTO auth_rate_limits (key_hash, attempts, window_started_at) VALUES ($1, 0, now())`, [key]);
  await client.query(`UPDATE auth_rate_limits SET attempts=attempts+1 WHERE key_hash=$1`, [key]);
  const rate = await client.query(`SELECT attempts FROM auth_rate_limits WHERE key_hash=$1`, [key]);
  if (Number(rate.rows[0]?.attempts) !== 1) throw new Error('Persistência do rate limit falhou.');
  await client.query('ROLLBACK');
  console.log('OK: tabelas de autenticação, persistência do rate limit e revogação de sessão validados em homologação.');
} catch (error) {
  await client.query('ROLLBACK');
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
