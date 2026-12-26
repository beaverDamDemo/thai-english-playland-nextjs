import { NextResponse } from 'next/server';
import { db } from '@/app/_lib/server/db';
import { getCurrentSessionUser, verifyPassword } from '@/app/_lib/server/auth';
import {
  checkLoginLimit,
  clearLoginFailures,
  ipHashOf,
  recordLoginFailure,
  tooManyTriesMessage,
} from '@/app/_lib/server/loginLimit';
import { isMailAvailable } from '@/app/_lib/server/mail';
import { INVALID_EMAIL, cancelResetLinks, parseEmail } from '@/app/_lib/server/passwordReset';

const notSignedIn = () => NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });

/** The signed-in player's own email, for Settings. */
export async function GET() {
  const user = await getCurrentSessionUser();
  if (!user) return notSignedIn();
  if (!isMailAvailable()) return NextResponse.json({ ok: true, available: false, email: null });
  const [row] = await db<Array<{ email: string | null }>>`
    SELECT email FROM public.thai_english_playland_users WHERE id = ${user.id};
  `;
  return NextResponse.json({ ok: true, available: true, email: row?.email ?? null });
}

/**
 * Save or remove (empty) the email. It can open the account, so it needs the password, and
 * wrong ones count towards the login limit.
 */
export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) return notSignedIn();
  if (!isMailAvailable()) {
    return NextResponse.json({ ok: false, error: 'Not available. · ยังใช้ไม่ได้' }, { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const remove = typeof body?.email === 'string' && body.email.trim() === '';
  const email = remove ? null : parseEmail(body?.email);
  if (!remove && !email) return NextResponse.json({ ok: false, error: INVALID_EMAIL }, { status: 400 });
  const password = typeof body?.password === 'string' ? body.password : '';

  const ipHash = ipHashOf(request);
  const limit = await checkLoginLimit(user.username, ipHash);
  if (limit.blocked) {
    return NextResponse.json(
      { ok: false, error: tooManyTriesMessage(limit.retryAfterSeconds) },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }
  const [row] = await db<Array<{ password_hash: string }>>`
    SELECT password_hash FROM public.thai_english_playland_users WHERE id = ${user.id};
  `;
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    await recordLoginFailure(user.username, ipHash);
    return NextResponse.json({ ok: false, error: 'The password is wrong. · รหัสผ่านไม่ถูกต้อง' }, { status: 403 });
  }

  await clearLoginFailures(user.username);
  await db`
    UPDATE public.thai_english_playland_users SET email = ${email}, updated_at = NOW() WHERE id = ${user.id};
  `;
  // Links sent to the old address must not work any more.
  await cancelResetLinks(user.id);
  return NextResponse.json({ ok: true, email });
}
