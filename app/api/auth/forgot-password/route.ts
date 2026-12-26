import { after, NextResponse } from 'next/server';
import { ipHashOf } from '@/app/_lib/server/loginLimit';
import { isMailAvailable } from '@/app/_lib/server/mail';
import { INVALID_EMAIL, allowResetRequest, parseEmail, sendResetLinks } from '@/app/_lib/server/passwordReset';

export const dynamic = 'force-dynamic';

/** Whether this site can send email; without it the pages hide everything about email. */
export async function GET() {
  return NextResponse.json({ ok: true, available: isMailAvailable() });
}

/**
 * Email a reset link. The answer is the same whether the address is known or not, and the
 * work happens after it, so nobody can find out who has an account here.
 */
export async function POST(request: Request) {
  if (!isMailAvailable()) {
    return NextResponse.json({ ok: false, error: 'Not available. · ยังใช้ไม่ได้' }, { status: 404 });
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = parseEmail(body?.email);
  if (!email) return NextResponse.json({ ok: false, error: INVALID_EMAIL }, { status: 400 });

  try {
    if (!(await allowResetRequest(email, ipHashOf(request)))) {
      return NextResponse.json(
        { ok: false, error: 'Too many requests. Please try again later. · ขอหลายครั้งเกินไป กรุณาลองใหม่ภายหลัง' },
        { status: 429 },
      );
    }
  } catch (error) {
    console.error('Password reset request failed:', error);
    return NextResponse.json(
      { ok: false, error: 'Something went wrong. Please try again later. · เกิดข้อผิดพลาด กรุณาลองใหม่ภายหลัง' },
      { status: 500 },
    );
  }

  after(async () => {
    try {
      await sendResetLinks(email);
    } catch (error) {
      console.error('Could not send a password reset email:', error);
    }
  });
  return NextResponse.json({ ok: true });
}
