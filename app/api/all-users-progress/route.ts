import { NextResponse } from 'next/server';
import { db } from '@/app/_lib/server/db';
import { curriculumZones, type CurriculumZoneId } from '@/app/_games/curriculum';
import { playerDays } from '@/app/_lib/server/playerDays';
import { getUserCountries } from '@/app/_lib/server/userCountry';

type ZoneStats = {
  /** Playable lessons in the zone this user has completed. */
  completed_lessons: number;
  correct_answers: number;
  wrong_answers: number;
  quiz_attempts: number;
  total_moves_earned: number;
};

type UserZoneProgress = {
  id: number;
  username: string;
  created_at: Date;
  last_active: Date | null;
  /** ISO country code from the player's last visit, or null when unknown. */
  country: string | null;
  /** Different calendar days this player did something in a lesson. */
  days_active: number;
  zones: Record<CurriculumZoneId, ZoneStats>;
};

const lessonZone = new Map<string, { zoneId: CurriculumZoneId; playable: boolean }>(
  curriculumZones.flatMap((zone) =>
    zone.lessons.map((lesson) => [lesson.id, { zoneId: zone.id, playable: Boolean(lesson.href) }] as const),
  ),
);

function emptyZones(): Record<CurriculumZoneId, ZoneStats> {
  return Object.fromEntries(
    curriculumZones.map((zone) => [zone.id, {
      completed_lessons: 0, correct_answers: 0, wrong_answers: 0, quiz_attempts: 0, total_moves_earned: 0,
    }]),
  ) as Record<CurriculumZoneId, ZoneStats>;
}

/** Every player's per-zone progress, built from per-lesson records. Public on purpose. */
export async function GET() {
  const rows = await db<Array<{
    id: number;
    username: string;
    created_at: Date;
    lesson_id: string | null;
    completed_at: Date | null;
    correct_answers: number | null;
    wrong_answers: number | null;
    quiz_attempts: number | null;
    total_moves_earned: number | null;
    updated_at: Date | null;
  }>>`
    SELECT
      u.id,
      u.username,
      u.created_at,
      p.lesson_id,
      p.completed_at,
      p.correct_answers,
      p.wrong_answers,
      p.quiz_attempts,
      p.total_moves_earned,
      p.updated_at
    FROM public.thai_english_playland_users u
    LEFT JOIN public.thai_english_playland_lesson_progress p ON u.id = p.user_id
    ORDER BY u.created_at DESC;
  `;

  const usersMap = new Map<number, UserZoneProgress>();

  for (const row of rows) {
    let user = usersMap.get(row.id);
    if (!user) {
      user = { id: row.id, username: row.username, created_at: row.created_at, last_active: null, country: null, days_active: 0, zones: emptyZones() };
      usersMap.set(row.id, user);
    }

    const lesson = row.lesson_id ? lessonZone.get(row.lesson_id) : undefined;
    if (!lesson) continue;

    if (row.updated_at && (!user.last_active || row.updated_at > user.last_active)) {
      user.last_active = row.updated_at;
    }

    const stats = user.zones[lesson.zoneId];
    if (row.completed_at && lesson.playable) stats.completed_lessons += 1;
    stats.correct_answers += row.correct_answers ?? 0;
    stats.wrong_answers += row.wrong_answers ?? 0;
    stats.quiz_attempts += row.quiz_attempts ?? 0;
    stats.total_moves_earned += row.total_moves_earned ?? 0;
  }

  const daysActive = await db<Array<{ user_id: number; days: number }>>`
    SELECT user_id, COUNT(DISTINCT day)::integer AS days
    FROM (${playerDays()}) d
    GROUP BY user_id;
  `;
  for (const { user_id, days } of daysActive) {
    const user = usersMap.get(user_id);
    if (user) user.days_active = days;
  }

  for (const [userId, country] of await getUserCountries()) {
    const user = usersMap.get(userId);
    if (user) user.country = country;
  }

  return NextResponse.json({ ok: true, users: Array.from(usersMap.values()) });
}
