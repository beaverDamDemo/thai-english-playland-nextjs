import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/app/_lib/server/db';
import {
  SESSION_COOKIE_NAME,
  getCurrentSessionUser,
  hashPassword,
  isValidPassword,
  verifyPassword,
} from '@/app/_lib/server/auth';
import {
  checkLoginLimit,
  clearLoginFailures,
  ipHashOf,
  recordLoginFailure,
  tooManyTriesMessage,
} from '@/app/_lib/server/loginLimit';
import { cancelResetLinks } from '@/app/_lib/server/passwordReset';

type ChangePasswordBody = {
  currentPassword?: string;
  newPassword?: string;
};

/**
 * Change the signed-in user's password. The current password must be right (wrong
 * tries count towards the login limit). Other devices are signed out; this one stays.
 */
export async function POST(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as ChangePasswordBody;
  const currentPassword = body.currentPassword ?? '';
  const newPassword = body.newPassword ?? '';

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { ok: false, error: 'Please fill in both passwords. · กรุณากรอกรหัสผ่านทั้งสองช่อง' },
      { status: 400 },
    );
  }
  if (!isValidPassword(newPassword)) {
    return NextResponse.json(
      { ok: false, error: 'The new password must be at least 8 characters. · รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร' },
      { status: 400 },
    );
  }
  if (newPassword === currentPassword) {
    return NextResponse.json(
      { ok: false, error: 'The new password is the same as the old one. · รหัสผ่านใหม่เหมือนรหัสผ่านเดิม' },
      { status: 400 },
    );
  }

  const ipHash = ipHashOf(request);
  const limit = await checkLoginLimit(user.username, ipHash);
  if (limit.blocked) {
    return NextResponse.json(
      { ok: false, error: tooManyTriesMessage(limit.retryAfterSeconds) },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const [row] = await db<Array<{ password_hash: string }>>`
    SELECT password_hash FROM public.thai_english_playland_users WHERE id = ${user.id} LIMIT 1;
  `;
  if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
    await recordLoginFailure(user.username, ipHash);
    return NextResponse.json(
      { ok: false, error: 'The current password is wrong. · รหัสผ่านปัจจุบันไม่ถูกต้อง' },
      { status: 403 },
    );
  }

  const passwordHash = await hashPassword(newPassword);
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value ?? '';
  await db.begin(async (sql) => {
    await sql.unsafe(
      `UPDATE public.thai_english_playland_users
       SET password_hash = $1, updated_at = NOW()
       WHERE id = $2;`,
      [passwordHash, user.id],
    );
    // Anyone signed in elsewhere with the old password is signed out.
    await sql.unsafe(
      `DELETE FROM public.thai_english_playland_user_sessions
       WHERE user_id = $1 AND session_token <> $2;`,
      [user.id, token],
    );
  });
  await clearLoginFailures(user.username);
  await cancelResetLinks(user.id);

  return NextResponse.json({ ok: true });
}
