import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import postgres from 'postgres';

const envLine = readFileSync('.env.local', 'utf8').split(/\r?\n/)
  .find((line) => line.startsWith('DATABASE_URL='));
if (!envLine) throw new Error('DATABASE_URL is missing from .env.local.');
const databaseUrl = envLine.slice('DATABASE_URL='.length).trim().replace(/^["']|["']$/g, '');
const baseUrl = process.env.TEST_BASE_URL ?? 'http://localhost:4200';
const localHosts = ['localhost', '127.0.0.1', '[::1]'];
if (!localHosts.includes(new URL(databaseUrl).hostname) || !localHosts.includes(new URL(baseUrl).hostname)) {
  throw new Error('Integration tests require a local database and server.');
}

const PASSWORD = 'Testpass123!';

async function call(path, body, token, ip) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Cookie = `playland_session=${token}`;
  // A made-up address per test, so the per-IP limit never blocks other tests.
  if (ip) headers['X-Forwarded-For'] = ip;
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST', headers, body: JSON.stringify(body), redirect: 'manual',
  });
  const cookie = response.headers.get('set-cookie')?.match(/playland_session=([^;]+)/)?.[1];
  return { status: response.status, body: await response.json().catch(() => ({})), token: cookie, headers: response.headers };
}

const testIp = () => `203.0.113.${1 + Math.floor(Math.random() * 250)}`;

test('login is limited after 5 wrong passwords, and a right one clears the count', async () => {
  const db = postgres(databaseUrl, { max: 1 });
  const username = `test_auth_${randomBytes(5).toString('hex')}`;
  const ip = testIp();
  try {
    assert.equal((await call('/api/auth/register', { username, password: PASSWORD }, null, ip)).status, 200);

    // A right password clears earlier misses.
    for (let i = 0; i < 4; i++) {
      assert.equal((await call('/api/auth/login', { username, password: 'wrong-password' }, null, ip)).status, 401);
    }
    assert.equal((await call('/api/auth/login', { username, password: PASSWORD }, null, ip)).status, 200);

    for (let i = 0; i < 5; i++) {
      assert.equal((await call('/api/auth/login', { username, password: 'wrong-password' }, null, ip)).status, 401);
    }
    // Now even the right password waits.
    const blocked = await call('/api/auth/login', { username, password: PASSWORD }, null, ip);
    assert.equal(blocked.status, 429);
    assert.match(blocked.body.error, /Too many wrong passwords/);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);

    // Unknown usernames count too (no way to tell them apart from wrong passwords).
    const ghost = `ghost_${randomBytes(5).toString('hex')}`;
    for (let i = 0; i < 5; i++) {
      assert.equal((await call('/api/auth/login', { username: ghost, password: 'x' }, null, testIp())).status, 401);
    }
    assert.equal((await call('/api/auth/login', { username: ghost, password: 'x' }, null, testIp())).status, 429);
    await db`DELETE FROM public.thai_english_playland_login_attempts WHERE username = ${ghost}`;
  } finally {
    await db`DELETE FROM public.thai_english_playland_login_attempts WHERE lower(username) = lower(${username})`;
    await db`DELETE FROM public.thai_english_playland_users WHERE username = ${username}`;
    await db.end();
  }
});

test('change password checks the old one and signs out other devices', async () => {
  const db = postgres(databaseUrl, { max: 1 });
  const username = `test_auth_${randomBytes(5).toString('hex')}`;
  const ip = testIp();
  const newPassword = 'NewPass456!';
  try {
    const first = await call('/api/auth/register', { username, password: PASSWORD }, null, ip);
    assert.equal(first.status, 200);
    const second = await call('/api/auth/login', { username, password: PASSWORD }, null, ip);
    assert.equal(second.status, 200);

    assert.equal((await call('/api/auth/change-password', { currentPassword: PASSWORD, newPassword }, null, ip)).status, 401);
    assert.equal((await call('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: 'short' }, first.token, ip)).status, 400);
    assert.equal((await call('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: PASSWORD }, first.token, ip)).status, 400);
    assert.equal((await call('/api/auth/change-password', { currentPassword: 'wrong-password', newPassword }, first.token, ip)).status, 403);

    const changed = await call('/api/auth/change-password', { currentPassword: PASSWORD, newPassword }, first.token, ip);
    assert.equal(changed.status, 200);
    assert.equal(changed.body.ok, true);

    // This device stays signed in; the other one is signed out.
    const sessions = await db`
      SELECT s.session_token FROM public.thai_english_playland_user_sessions s
      JOIN public.thai_english_playland_users u ON u.id = s.user_id
      WHERE u.username = ${username}
    `;
    assert.deepEqual(sessions.map((row) => row.session_token), [first.token]);

    assert.equal((await call('/api/auth/login', { username, password: PASSWORD }, null, ip)).status, 401);
    assert.equal((await call('/api/auth/login', { username, password: newPassword }, null, ip)).status, 200);
  } finally {
    await db`DELETE FROM public.thai_english_playland_login_attempts WHERE lower(username) = lower(${username})`;
    await db`DELETE FROM public.thai_english_playland_users WHERE username = ${username}`;
    await db.end();
  }
});
