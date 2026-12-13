import crypto from 'crypto';
import { db } from './db';

/**
 * Slows down password guessing. Only failed tries are stored (login_attempts);
 * a right password clears the failures for that username.
 *
 * - One account: 5 wrong passwords in 15 minutes locks it for the rest of the window.
 * - One network (IP): 20 wrong passwords in 15 minutes, across any usernames.
 *
 * If the table is missing (migration 007 not applied yet) or the database errors,
 * logins are allowed: the limiter must never lock everyone out.
 */
const WINDOW_MINUTES = 15;
const MAX_FAILS_PER_USERNAME = 5;
const MAX_FAILS_PER_IP = 20;

export type LoginLimit = { blocked: false } | { blocked: true; retryAfterSeconds: number };

/** A hash of the caller's IP address, so the address itself is never stored. */
export function ipHashOf(request: Request): string | null {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip')?.trim();
  if (!ip) return null;
  return crypto.createHash('sha256').update(`playland-login:${ip}`).digest('hex');
}

export async function checkLoginLimit(username: string, ipHash: string | null): Promise<LoginLimit> {
  try {
    const [row] = await db<Array<{ user_fails: number; user_oldest: Date | null; ip_fails: number; ip_oldest: Date | null }>>`
      SELECT
        COUNT(*) FILTER (WHERE lower(username) = lower(${username}))::int AS user_fails,
        MIN(created_at) FILTER (WHERE lower(username) = lower(${username})) AS user_oldest,
        COUNT(*) FILTER (WHERE ip_hash = ${ipHash})::int AS ip_fails,
        MIN(created_at) FILTER (WHERE ip_hash = ${ipHash}) AS ip_oldest
      FROM public.thai_english_playland_login_attempts
      WHERE created_at > NOW() - make_interval(mins => ${WINDOW_MINUTES})
        AND (lower(username) = lower(${username}) OR ip_hash = ${ipHash});
    `;
    const oldest =
      row.user_fails >= MAX_FAILS_PER_USERNAME ? row.user_oldest
      : row.ip_fails >= MAX_FAILS_PER_IP ? row.ip_oldest
      : null;
    if (!oldest) return { blocked: false };
    const unlocksAt = new Date(oldest).getTime() + WINDOW_MINUTES * 60 * 1000;
    return { blocked: true, retryAfterSeconds: Math.max(1, Math.ceil((unlocksAt - Date.now()) / 1000)) };
  } catch (error) {
    console.error('Login limit check failed (allowing the login):', error);
    return { blocked: false };
  }
}

export async function recordLoginFailure(username: string, ipHash: string | null): Promise<void> {
  try {
    await db`
      INSERT INTO public.thai_english_playland_login_attempts (username, ip_hash)
      VALUES (${username.slice(0, 255)}, ${ipHash});
    `;
    // Housekeeping: old tries never count again.
    await db`
      DELETE FROM public.thai_english_playland_login_attempts
      WHERE created_at < NOW() - INTERVAL '1 day';
    `;
  } catch (error) {
    console.error('Could not record a failed login:', error);
  }
}

export async function clearLoginFailures(username: string): Promise<void> {
  try {
    await db`
      DELETE FROM public.thai_english_playland_login_attempts
      WHERE lower(username) = lower(${username});
    `;
  } catch (error) {
    console.error('Could not clear failed logins:', error);
  }
}

/** The 429 message, in English and Thai. */
export function tooManyTriesMessage(retryAfterSeconds: number): string {
  const minutes = Math.ceil(retryAfterSeconds / 60);
  return `Too many wrong passwords. Please wait ${minutes} minute${minutes === 1 ? '' : 's'} and try again. · ใส่รหัสผ่านผิดหลายครั้งเกินไป กรุณารอ ${minutes} นาทีแล้วลองใหม่`;
}
