import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, hashPassword, isValidPassword } from '@/app/_lib/server/auth';
import { clearLoginFailures } from '@/app/_lib/server/loginLimit';
import { resetPassword } from '@/app/_lib/server/passwordReset';

const BAD_LINK = 'This link is old or already used. Please ask for a new one. · ลิงก์นี้หมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ใหม่';

/** Set a new password with the secret from an emailed link. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { token?: unknown; password?: unknown } | null;
  const { token, password } = body ?? {};

  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) {
    return NextResponse.json({ ok: false, error: BAD_LINK }, { status: 400 });
  }
  if (typeof password !== 'string' || !isValidPassword(password)) {
    return NextResponse.json(
      { ok: false, error: 'The new password must be at least 8 characters. · รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร' },
      { status: 400 },
    );
  }

  const username = await resetPassword(token, await hashPassword(password));
  if (!username) return NextResponse.json({ ok: false, error: BAD_LINK }, { status: 400 });

  await clearLoginFailures(username);
  const response = NextResponse.json({ ok: true, username });
  // This browser may have been signed in; every session has just ended.
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
