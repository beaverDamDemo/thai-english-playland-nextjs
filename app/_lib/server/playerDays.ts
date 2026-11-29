import { db } from './db';

/**
 * One row (user_id, day) for every calendar day a player did something in a lesson.
 *
 * daily_lesson_activity is the main source, but it only started recording on a set
 * date and only when answers are sent, so lesson_progress start / update / completion
 * dates are merged in too. Use it as a subquery: db`... FROM (${playerDays()}) d ...`.
 */
export function playerDays() {
  return db`
    SELECT user_id, activity_date AS day
    FROM public.thai_english_playland_daily_lesson_activity
    UNION
    SELECT user_id, started_at::date FROM public.thai_english_playland_lesson_progress
    UNION
    SELECT user_id, updated_at::date FROM public.thai_english_playland_lesson_progress
    UNION
    SELECT user_id, completed_at::date FROM public.thai_english_playland_lesson_progress
    WHERE completed_at IS NOT NULL
  `;
}
