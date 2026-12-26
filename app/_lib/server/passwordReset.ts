import crypto from 'crypto';
import { db } from './db';
import { sendMail } from './mail';

const LINK_MINUTES = 60;
/** Limits per hour for one email and one network, and per day for the whole app (Gmail allows about 500). */
const MAX_PER_EMAIL = 3;
const MAX_PER_IP = 10;
const MAX_PER_DAY = 300;
/** Players on one email that get a link; the newest accounts first. */
const MAX_ACCOUNTS = 5;

const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex');

/** Trimmed and lower case, or null when it is not one plain email address. */
export function parseEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z0-9]$/.test(email)
    ? email
    : null;
}

export const INVALID_EMAIL = 'Please check the email address. · กรุณาตรวจสอบอีเมล';

/**
 * Where links point. Never taken from the request: a faked Host header could otherwise
 * send a player's secret link to another site.
 */
function siteUrl(): string | null {
  const configured = process.env.APP_URL?.trim().replace(/\/+$/, '');
  if (configured) return configured;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return process.env.NODE_ENV === 'production' ? null : 'http://localhost:4200';
}

/** Counts this request, and says whether it is still within the limits. */
export async function allowResetRequest(email: string, ipHash: string | null): Promise<boolean> {
  const emailHash = sha256(`playland-reset:${email}`);
  await db`DELETE FROM public.thai_english_playland_reset_requests WHERE created_at < NOW() - INTERVAL '1 day';`;
  // Counted first, so requests sent at the same moment cannot slip past the limit.
  await db`
    INSERT INTO public.thai_english_playland_reset_requests (email_hash, ip_hash)
    VALUES (${emailHash}, ${ipHash});
  `;
  const [row] = await db<Array<{ by_email: number; by_ip: number; today: number }>>`
    SELECT
      COUNT(*) FILTER (WHERE email_hash = ${emailHash} AND created_at > NOW() - INTERVAL '1 hour')::int AS by_email,
      COUNT(*) FILTER (WHERE ip_hash = ${ipHash} AND created_at > NOW() - INTERVAL '1 hour')::int AS by_ip,
      COUNT(*)::int AS today
    FROM public.thai_english_playland_reset_requests;
  `;
  return row.by_email <= MAX_PER_EMAIL && row.by_ip <= MAX_PER_IP && row.today <= MAX_PER_DAY;
}

/** Emails a one-time link for every player with this address. Does nothing if there is none. */
export async function sendResetLinks(email: string): Promise<void> {
  const users = await db<Array<{ id: number; username: string }>>`
    SELECT id, username FROM public.thai_english_playland_users
    WHERE email = ${email}
    ORDER BY id DESC
    LIMIT ${MAX_ACCOUNTS};
  `;
  if (users.length === 0) return;
  const site = siteUrl();
  if (!site) throw new Error('APP_URL is not set, so no reset link can be made.');

  await db`DELETE FROM public.thai_english_playland_password_resets WHERE expires_at <= NOW();`;
  const links: Array<{ username: string; url: string }> = [];
  for (const user of users) {
    const token = crypto.randomBytes(32).toString('hex');
    await db`
      INSERT INTO public.thai_english_playland_password_resets (token_hash, user_id, expires_at)
      VALUES (${sha256(token)}, ${user.id}, NOW() + make_interval(mins => ${LINK_MINUTES}));
    `;
    // After "#", so the secret never reaches server logs.
    links.push({ username: user.username, url: `${site}/reset-password#${token}` });
  }

  await sendMail({
    to: email,
    subject: 'New password · ตั้งรหัสผ่านใหม่ | Thai English Playland',
    text: [
      'Choose a new password for Thai English Playland:',
      'ตั้งรหัสผ่านใหม่สำหรับ Thai English Playland:',
      '',
      ...links.flatMap(({ username, url }) => [`Username · ชื่อผู้ใช้: ${username}`, url, '']),
      'The link works once, for 1 hour.',
      'ลิงก์ใช้ได้ครั้งเดียว ภายใน 1 ชั่วโมง',
      '',
      'If you did not ask for this, do nothing. Your password stays the same.',
      'หากคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านจะเหมือนเดิม',
    ].join('\n'),
    // Usernames are only letters, numbers, _ and -, so they are safe inside HTML.
    html: `<div style="font-family:sans-serif;max-width:460px;margin:auto;color:#1f2a44;font-size:16px;line-height:1.5">
<h2 style="color:#5b21b6">Thai English Playland</h2>
<p>Choose a new password.<br>ตั้งรหัสผ่านใหม่</p>
${links.map(({ username, url }) => `<p>Username · ชื่อผู้ใช้: <b>${username}</b></p>
<p><a href="${url}" style="display:inline-block;padding:14px 22px;border-radius:14px;background:#7c3aed;color:#fff;font-weight:bold;text-decoration:none">New password · ตั้งรหัสผ่านใหม่</a></p>`).join('\n')}
<p>The link works once, for 1 hour.<br>ลิงก์ใช้ได้ครั้งเดียว ภายใน 1 ชั่วโมง</p>
<p style="color:#5b6478;font-size:14px">If you did not ask for this, do nothing. Your password stays the same.<br>หากคุณไม่ได้ขอ ไม่ต้องทำอะไร รหัสผ่านจะเหมือนเดิม</p>
</div>`,
  });
}

/** Uses up a link and sets the password. Every device is signed out. Null = bad or old link. */
export async function resetPassword(token: string, passwordHash: string): Promise<string | null> {
  return db.begin(async (sql) => {
    // Deleting the row claims the link, so it can never be used twice.
    const [link] = await sql.unsafe<Array<{ user_id: number }>>(
      `DELETE FROM public.thai_english_playland_password_resets
       WHERE token_hash = $1 AND expires_at > NOW()
       RETURNING user_id;`,
      [sha256(token)],
    );
    if (!link) return null;
    const [user] = await sql.unsafe<Array<{ username: string }>>(
      `UPDATE public.thai_english_playland_users
       SET password_hash = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING username;`,
      [passwordHash, link.user_id],
    );
    await sql.unsafe(`DELETE FROM public.thai_english_playland_password_resets WHERE user_id = $1;`, [link.user_id]);
    await sql.unsafe(`DELETE FROM public.thai_english_playland_user_sessions WHERE user_id = $1;`, [link.user_id]);
    return user?.username ?? null;
  });
}

/** Old links stop working once the password or email changes. */
export async function cancelResetLinks(userId: number): Promise<void> {
  try {
    await db`DELETE FROM public.thai_english_playland_password_resets WHERE user_id = ${userId};`;
  } catch (error) {
    // The table comes with migration 008; without it there are no links to cancel.
    if ((error as { code?: string }).code !== '42P01') throw error;
  }
}
