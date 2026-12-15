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

test('each zone keeps its own totals, decided by the lesson', async () => {
  const db = postgres(databaseUrl, { max: 1 });
  const username = `test_zone_${randomBytes(6).toString('hex')}`;
  const token = randomBytes(32).toString('hex');
  const [user] = await db`
    INSERT INTO public.thai_english_playland_users (username, password_hash)
    VALUES (${username}, 'test-only') RETURNING id
  `;
  try {
    await db`
      INSERT INTO public.thai_english_playland_user_sessions (user_id, session_token, expires_at)
      VALUES (${user.id}, ${token}, NOW() + INTERVAL '1 hour')
    `;
    const request = async (path, method = 'GET', body) => {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', Cookie: `playland_session=${token}` },
        body: body === undefined ? undefined : JSON.stringify(body),
        redirect: 'manual',
      });
      return { status: response.status, body: await response.json() };
    };
    const answer = (lessonId, gameMode) => request('/api/progress', 'POST', {
      game_mode: gameMode, lesson_id: lessonId, delta: true,
      correct_answers: 1, wrong_answers: 0, quiz_attempts: 1,
    });

    // Chiang Mai lessons count for Chiang Mai even when the client names another zone.
    assert.equal((await answer('color-mixing', 'starter')).status, 200);
    assert.equal((await answer('family-members', 'maze')).status, 200);
    // Phuket and Starter count for themselves.
    assert.equal((await answer('pronouns', undefined)).status, 200);
    assert.equal((await answer('alphabet', 'starter')).status, 200);

    const { body } = await request('/api/progress');
    assert.equal(body.progress['chiang-mai'].correct_answers, 2);
    assert.equal(body.progress.phuket.correct_answers, 1);
    assert.equal(body.progress.starter.correct_answers, 1);
    assert.equal(body.progress.casino.correct_answers, 0);
    assert.equal(body.progress.pattaya.correct_answers, 0);
    assert.equal(body.progress.maze, undefined);

    // Without a lesson only a real zone key is accepted.
    const noLesson = { delta: true, correct_answers: 1 };
    assert.equal((await request('/api/progress', 'POST', { ...noLesson, game_mode: 'maze' })).status, 400);
    assert.equal((await request('/api/progress', 'POST', { ...noLesson, game_mode: 'pattaya' })).status, 200);

    // A zone reset clears that zone's totals and leaves the others.
    assert.equal((await request('/api/progress/reset', 'POST', { zone: 'everyday-vocabulary' })).status, 200);
    const after = (await request('/api/progress')).body.progress;
    assert.equal(after['chiang-mai'].correct_answers, 0);
    assert.equal(after.phuket.correct_answers, 1);
    assert.equal(after.starter.correct_answers, 1);
    assert.equal(after.pattaya.correct_answers, 1);
  } finally {
    await db`DELETE FROM public.thai_english_playland_users WHERE id = ${user.id} AND username = ${username}`;
    await db.end();
  }
});
