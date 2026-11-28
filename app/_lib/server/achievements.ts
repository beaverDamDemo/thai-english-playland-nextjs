import { db } from '@/app/_lib/server/db';
import { curriculumZones, getPlayableLessons, type CurriculumZoneId } from '@/app/_games/curriculum';
import { ACHIEVEMENTS, ZONE_BADGES } from '@/app/_lib/achievementDefs';

export { ACHIEVEMENTS } from '@/app/_lib/achievementDefs';
export type { AchievementCategory, AchievementDef } from '@/app/_lib/achievementDefs';

/**
 * Seed the definitions table (idempotent upsert).
 * Called lazily when the achievements API is hit.
 */
let didSeed = false;
export async function seedAchievementDefinitions(): Promise<void> {
  if (didSeed) return;
  for (const a of ACHIEVEMENTS) {
    await db`
      INSERT INTO public.thai_english_playland_achievement_definitions
        (id, title, description, icon, category, sort_order)
      VALUES (${a.id}, ${a.title}, ${a.description}, ${a.icon}, ${a.category}, ${a.sortOrder})
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        icon = EXCLUDED.icon,
        category = EXCLUDED.category,
        sort_order = EXCLUDED.sort_order;
    `;
  }
  didSeed = true;
}

type ProgressRow = {
  game_mode: string;
  unlocked_lessons: number;
  correct_answers: number;
  wrong_answers: number;
  quiz_attempts: number;
  total_moves_earned: number;
};

async function getProgress(userId: number): Promise<ProgressRow[]> {
  return await db<ProgressRow[]>`
    SELECT game_mode, unlocked_lessons, correct_answers, wrong_answers, quiz_attempts, total_moves_earned
    FROM public.thai_english_playland_user_progress
    WHERE user_id = ${userId};
  `;
}

async function getEarnedIds(userId: number): Promise<Set<string>> {
  const rows = await db<{ achievement_id: string }[]>`
    SELECT achievement_id
    FROM public.thai_english_playland_user_achievements
    WHERE user_id = ${userId};
  `;
  return new Set(rows.map((r) => r.achievement_id));
}

/**
 * Award an achievement. Returns true only if this call earned it, so two saves arriving
 * at once can't both announce the same achievement.
 */
export async function awardAchievement(userId: number, achievementId: string): Promise<boolean> {
  const rows = await db`
    INSERT INTO public.thai_english_playland_user_achievements (user_id, achievement_id)
    VALUES (${userId}, ${achievementId})
    ON CONFLICT (user_id, achievement_id) DO NOTHING
    RETURNING achievement_id;
  `;
  return rows.length > 0;
}

/** A "play day" for the days-in-a-row achievements starts at midnight in this time zone. */
const PLAY_DAY_TIME_ZONE = 'Asia/Bangkok';

/**
 * Update consecutive-days tracking for today's activity.
 * Returns the new consecutive_days count.
 */
async function updateConsecutiveDays(userId: number): Promise<number> {
  // All date maths happens in the database, in learners' local time (Thailand), so the
  // result can't depend on the Node server's or the database's own time zone. (Mixing
  // them used to count a "new day" on every request.)
  const rows = await db<Array<{ consecutive_days: number; max_consecutive_days: number; days_since: number | null }>>`
    SELECT consecutive_days, max_consecutive_days,
      ((NOW() AT TIME ZONE ${PLAY_DAY_TIME_ZONE})::date - last_play_date) AS days_since
    FROM public.thai_english_playland_user_streak_state
    WHERE user_id = ${userId};
  `;

  if (rows.length === 0) {
    // Two progress saves can arrive at once for a new player; the second one must not fail.
    await db`
      INSERT INTO public.thai_english_playland_user_streak_state
        (user_id, last_play_date, consecutive_days, max_consecutive_days)
      VALUES (${userId}, (NOW() AT TIME ZONE ${PLAY_DAY_TIME_ZONE})::date, 1, 1)
      ON CONFLICT (user_id) DO NOTHING;
    `;
    return 1;
  }

  const row = rows[0];
  const daysSince = row.days_since === null ? null : Number(row.days_since);
  // Already played today: keep the count.
  if (daysSince === 0) return row.consecutive_days;
  // Played yesterday: the run continues. Anything else (gap, or no date yet) starts again.
  const nextConsecutive = daysSince === 1 ? row.consecutive_days + 1 : 1;

  const nextMax = Math.max(row.max_consecutive_days, nextConsecutive);
  await db`
    UPDATE public.thai_english_playland_user_streak_state
    SET last_play_date = (NOW() AT TIME ZONE ${PLAY_DAY_TIME_ZONE})::date,
        consecutive_days = ${nextConsecutive},
        max_consecutive_days = ${nextMax},
        updated_at = NOW()
    WHERE user_id = ${userId};
  `;
  return nextConsecutive;
}

/**
 * Evaluate and award all progress-based achievements (milestones, days, explorer).
 * Called after progress is saved (e.g. from /api/progress POST).
 * Streak/perfect/comeback achievements require per-answer events and are handled elsewhere.
 */
export async function evaluateProgressAchievements(userId: number): Promise<string[]> {
  await seedAchievementDefinitions();
  const [progress, earned] = await Promise.all([
    getProgress(userId),
    getEarnedIds(userId),
  ]);
  const completedRows = await db<{ lesson_id: string }[]>`
    SELECT lesson_id
    FROM public.thai_english_playland_lesson_progress
    WHERE user_id = ${userId} AND completed_at IS NOT NULL;
  `;
  const completed = new Set(completedRows.map((row) => row.lesson_id));
  // Every lesson the learner has opened (a lesson_progress row is created on first play).
  const playedRows = await db<{ lesson_id: string }[]>`
    SELECT lesson_id
    FROM public.thai_english_playland_lesson_progress
    WHERE user_id = ${userId};
  `;

  const newlyEarned: string[] = [];
  const award = async (id: string) => {
    if (earned.has(id)) return;
    if (await awardAchievement(userId, id)) newlyEarned.push(id);
  };

  const lessonsCompleted = completedRows.length;
  if (lessonsCompleted >= 1) await award('lessons_1');
  if (lessonsCompleted >= 3) await award('lessons_3');
  if (lessonsCompleted >= 10) await award('lessons_10');

  // Correct total milestones
  const totalCorrect = progress.reduce((sum, p) => sum + p.correct_answers, 0);
  if (totalCorrect >= 50) await award('correct_50');
  if (totalCorrect >= 100) await award('correct_100');
  if (totalCorrect >= 200) await award('correct_200');

  // Explorer: has played at least one lesson in every curriculum zone.
  const played = new Set(playedRows.map((row) => row.lesson_id));
  const playedEveryZone = curriculumZones.every((zone) =>
    zone.lessons.some((lesson) => played.has(lesson.id)),
  );
  if (playedEveryZone) await award('explorer');

  // Zone badges: every playable lesson in the zone finished ("coming soon" lessons don't
  // count). A zone with nothing playable yet can't be finished, so it never awards.
  const finishedZone = (zoneId: CurriculumZoneId) => {
    const zone = curriculumZones.find((z) => z.id === zoneId);
    const playable = zone ? getPlayableLessons(zone) : [];
    return playable.length > 0 && playable.every((lesson) => completed.has(lesson.id));
  };
  for (const badge of ZONE_BADGES) {
    if (finishedZone(badge.zoneId)) await award(badge.id);
  }
  // Grand Tour: every playable lesson in the game, so a lesson added later is needed too.
  const allPlayable = curriculumZones.flatMap(getPlayableLessons);
  if (allPlayable.length > 0 && allPlayable.every((lesson) => completed.has(lesson.id))) {
    await award('grand_tour');
  }

  // Consecutive days
  const consecutive = await updateConsecutiveDays(userId);
  if (consecutive >= 3) await award('days_3');
  if (consecutive >= 7) await award('days_7');
  if (consecutive >= 30) await award('days_30');

  return newlyEarned;
}

export type EarnedAchievement = {
  id: string;
  earned_at: string;
};

export async function getUserAchievements(userId: number): Promise<EarnedAchievement[]> {
  const rows = await db<{ achievement_id: string; earned_at: Date }[]>`
    SELECT achievement_id, earned_at
    FROM public.thai_english_playland_user_achievements
    WHERE user_id = ${userId}
    ORDER BY earned_at DESC;
  `;
  return rows.map((r) => ({
    id: r.achievement_id,
    earned_at: r.earned_at.toISOString(),
  }));
}
