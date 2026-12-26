import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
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

test('a forgotten password is reset once, by a link for the saved email', async () => {
  const db = postgres(databaseUrl, { max: 1 });
  const id = randomBytes(5).toString('hex');
  const username = `test_auth_${id}`;
  // ".invalid" never exists, and the server never sends to it.
  const email = `test-${id}@example.invalid`;
  const newPassword = 'NewPass456!';
  const sha = (value) => createHash('sha256').update(value).digest('hex');
  const links = () => db`
    SELECT r.token_hash FROM public.thai_english_playland_password_resets r
    JOIN public.thai_english_playland_users u ON u.id = r.user_id WHERE u.username = ${username}`;
  const forgot = (address, ip = testIp()) => call('/api/auth/forgot-password', { email: address }, null, ip);
  const reset = (token, password = newPassword) => call('/api/auth/reset-password', { token, password });
  // The link itself is only in the email, so the test plants its own.
  const plant = async (expiry) => {
    const token = randomBytes(32).toString('hex');
    await db`INSERT INTO public.thai_english_playland_password_resets (token_hash, user_id, expires_at)
      SELECT ${sha(token)}, id, NOW() + ${expiry}::interval FROM public.thai_english_playland_users WHERE username = ${username}`;
    return token;
  };
  const hashes = [email, `nobody-${id}@example.invalid`].map((value) => sha(`playland-reset:${value}`));
  try {
    assert.equal((await call('/api/auth/register', { username, password: PASSWORD, email: 'not an email' }, null, testIp())).status, 400);
    const user = await call('/api/auth/register', { username, password: PASSWORD, email: ` ${email.toUpperCase()} ` }, null, testIp());
    assert.equal(user.status, 200);

    // Known and unknown addresses get the same answer; only the known one gets a link.
    const known = await forgot(email);
    const unknown = await forgot(`nobody-${id}@example.invalid`);
    assert.deepEqual([known.status, known.body], [200, { ok: true }]);
    assert.deepEqual([unknown.status, unknown.body], [200, { ok: true }]);
    for (let i = 0; i < 40 && (await links()).length === 0; i++) await new Promise((done) => setTimeout(done, 100));
    assert.equal((await links()).length, 1);
    assert.equal((await forgot('a@b.invalid, c@d.invalid')).status, 400);
    assert.equal((await forgot(email)).status, 200);
    assert.equal((await forgot(email)).status, 200);
    assert.equal((await forgot(email)).status, 429);

    assert.equal((await reset('f'.repeat(64))).status, 400);
    assert.equal((await reset(await plant('-1 minute'))).status, 400);
    const token = await plant('1 hour');
    assert.equal((await reset(token, 'short')).status, 400);
    // Two tries at the same moment: only one can win.
    const both = await Promise.all([reset(token), reset(token)]);
    assert.deepEqual(both.map((result) => result.status).sort(), [200, 400]);
    assert.equal(both.find((result) => result.status === 200).body.username, username);
    assert.equal((await links()).length, 0);
    const [{ sessions }] = await db`SELECT COUNT(*)::int AS sessions FROM public.thai_english_playland_user_sessions s
      JOIN public.thai_english_playland_users u ON u.id = s.user_id WHERE u.username = ${username}`;
    assert.equal(sessions, 0);
    assert.equal((await call('/api/auth/login', { username, password: PASSWORD }, null, testIp())).status, 401);
    const login = await call('/api/auth/login', { username, password: newPassword }, null, testIp());
    assert.equal(login.status, 200);

    // Changing the email needs the password, and cancels links sent to the old address.
    await plant('1 hour');
    const setEmail = (body, session) => call('/api/auth/email', body, session, testIp());
    assert.equal((await setEmail({ email: '', password: newPassword })).status, 401);
    assert.equal((await setEmail({ email: '', password: 'wrong-password' }, login.token)).status, 403);
    assert.equal((await links()).length, 1);
    assert.deepEqual((await setEmail({ email: '', password: newPassword }, login.token)).body, { ok: true, email: null });
    assert.equal((await links()).length, 0);

    // So does changing the password.
    await plant('1 hour');
    assert.equal((await call('/api/auth/change-password', { currentPassword: newPassword, newPassword: PASSWORD }, login.token, testIp())).status, 200);
    assert.equal((await links()).length, 0);
  } finally {
    await db`DELETE FROM public.thai_english_playland_reset_requests WHERE email_hash IN ${db(hashes)}`;
    await db`DELETE FROM public.thai_english_playland_login_attempts WHERE lower(username) = lower(${username})`;
    await db`DELETE FROM public.thai_english_playland_users WHERE username = ${username}`;
    await db.end();
  }
});
