import { NextResponse } from 'next/server';
import { getCurrentSessionUser } from '@/app/_lib/server/auth';
import { recordUserCountry } from '@/app/_lib/server/userCountry';

export async function GET(request: Request) {
  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ ok: true, authenticated: false, user: null });
  }

  await recordUserCountry(user.id, request);

  return NextResponse.json({
    ok: true,
    authenticated: true,
    user,
  });
}
