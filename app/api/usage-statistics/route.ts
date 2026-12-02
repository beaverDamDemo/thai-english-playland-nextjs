import { NextResponse } from "next/server";
import { db } from "@/app/_lib/server/db";
import { curriculumZones, zoneThemeGames } from "@/app/_games/curriculum";
import { playerDays } from "@/app/_lib/server/playerDays";
import { getUserCountries } from "@/app/_lib/server/userCountry";

export async function GET() {
  // One row per learner per lesson; aggregated per curriculum zone below.
  const lessonProgress = await db<{
    user_id: number;
    lesson_id: string;
    completed: boolean;
    quiz_attempts: number;
    correct_answers: number;
    wrong_answers: number;
  }[]>`
    SELECT user_id, lesson_id,
      (completed_at IS NOT NULL) AS completed,
      quiz_attempts::integer AS quiz_attempts,
      correct_answers::integer AS correct_answers,
      wrong_answers::integer AS wrong_answers
    FROM public.thai_english_playland_lesson_progress;
  `;
  // Get total users count
  const totalUsersResult = await db`
    SELECT COUNT(*) as count
    FROM public.thai_english_playland_users;
  `;
  const totalUsers = Number(totalUsersResult[0]?.count || 0);

  // Get users created on each of the last 30 calendar days, including today.
  const dailyUsersResult = await db`
    WITH days AS (
      SELECT generate_series(
        (CURRENT_DATE - 29)::timestamp,
        CURRENT_DATE::timestamp,
        INTERVAL '1 day'
      )::date AS day
    ),
    registrations AS (
      SELECT DATE(created_at) AS day, COUNT(*) AS count
      FROM public.thai_english_playland_users
      WHERE created_at >= CURRENT_DATE - 29
        AND created_at < CURRENT_DATE + 1
      GROUP BY DATE(created_at)
    )
    SELECT
      TO_CHAR(days.day, 'YYYY-MM-DD') AS date,
      COALESCE(registrations.count, 0) AS count
    FROM days
    LEFT JOIN registrations ON registrations.day = days.day
    ORDER BY days.day ASC;
  `;

  // Get users created in each of the last 12 calendar weeks, including this week.
  const weeklyUsersResult = await db`
    WITH weeks AS (
      SELECT generate_series(
        DATE_TRUNC('week', CURRENT_DATE::timestamp) - INTERVAL '11 weeks',
        DATE_TRUNC('week', CURRENT_DATE::timestamp),
        INTERVAL '1 week'
      )::date AS week_start
    ),
    registrations AS (
      SELECT DATE_TRUNC('week', created_at)::date AS week_start, COUNT(*) AS count
      FROM public.thai_english_playland_users
      WHERE created_at >= DATE_TRUNC('week', CURRENT_DATE::timestamp) - INTERVAL '11 weeks'
        AND created_at < DATE_TRUNC('week', CURRENT_DATE::timestamp) + INTERVAL '1 week'
      GROUP BY DATE_TRUNC('week', created_at)::date
    )
    SELECT
      TO_CHAR(weeks.week_start, 'YYYY-MM-DD') AS week_start,
      COALESCE(registrations.count, 0) AS count
    FROM weeks
    LEFT JOIN registrations ON registrations.week_start = weeks.week_start
    ORDER BY weeks.week_start ASC;
  `;

  // Get users created in each of the last 12 calendar months, including empty months.
  const monthlyUsersResult = await db`
    WITH months AS (
      SELECT generate_series(
        DATE_TRUNC('month', CURRENT_DATE::timestamp) - INTERVAL '11 months',
        DATE_TRUNC('month', CURRENT_DATE::timestamp),
        INTERVAL '1 month'
      )::date AS month_start
    ),
    registrations AS (
      SELECT DATE_TRUNC('month', created_at)::date AS month_start, COUNT(*) AS count
      FROM public.thai_english_playland_users
      WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE::timestamp) - INTERVAL '11 months'
      GROUP BY DATE_TRUNC('month', created_at)::date
    )
    SELECT
      TO_CHAR(months.month_start, 'YYYY-MM-DD') AS month_start,
      COALESCE(registrations.count, 0) AS count
    FROM months
    LEFT JOIN registrations ON registrations.month_start = months.month_start
    ORDER BY months.month_start ASC;
  `;

  // Averages per learner (anyone with at least one lesson record), across all their lessons.
  const engagementMetricsResult = await db`
    WITH per_user AS (
      SELECT
        user_id,
        SUM(quiz_attempts) AS attempts,
        SUM(correct_answers) AS correct,
        SUM(wrong_answers) AS wrong,
        SUM(total_moves_earned) AS moves
      FROM public.thai_english_playland_lesson_progress
      GROUP BY user_id
    )
    SELECT
      AVG(attempts) AS avg_quiz_attempts,
      AVG(correct) AS avg_correct_answers,
      AVG(wrong) AS avg_wrong_answers,
      AVG(moves) AS avg_moves_earned,
      AVG(CASE WHEN correct + wrong > 0 THEN (correct::float / (correct + wrong)) * 100 END) AS avg_success_rate
    FROM per_user;
  `;

  // Get most active users leaderboard
  const mostActiveUsersResult = await db`
    SELECT
      u.id,
      u.username,
      SUM(p.quiz_attempts) as total_attempts,
      SUM(p.correct_answers) as total_correct,
      SUM(p.wrong_answers) as total_wrong,
      SUM(p.total_moves_earned) as total_moves
    FROM public.thai_english_playland_users u
    JOIN public.thai_english_playland_lesson_progress p ON u.id = p.user_id
    GROUP BY u.id, u.username
    ORDER BY total_attempts DESC
    LIMIT 10;
  `;

  // Count distinct users who opened at least one lesson on each tracked day.
  const dailyLessonUsersResult = await db`
    WITH tracking AS (
      SELECT started_at
      FROM public.thai_english_playland_activity_tracking
      WHERE id = 1
    ),
    activity_days AS (
      SELECT generate_series(
        GREATEST(CURRENT_DATE - 29, tracking.started_at)::timestamp,
        CURRENT_DATE::timestamp,
        INTERVAL '1 day'
      )::date AS activity_date
      FROM tracking
    )
    SELECT
      TO_CHAR(days.activity_date, 'YYYY-MM-DD') AS date,
      COUNT(activity.user_id) AS count,
      TO_CHAR(tracking.started_at, 'YYYY-MM-DD') AS tracking_started_at
    FROM tracking
    JOIN activity_days days ON TRUE
    LEFT JOIN public.thai_english_playland_daily_lesson_activity activity
      ON activity.activity_date = days.activity_date
    GROUP BY days.activity_date, tracking.started_at
    ORDER BY days.activity_date ASC;
  `;

  // Lessons finished per day, all players together (last 30 days, empty days included).
  // Only a player's first finish of each lesson is stored, so replays are not counted.
  const dailyCompletionsResult = await db`
    SELECT
      TO_CHAR(days.day, 'YYYY-MM-DD') AS date,
      COUNT(p.user_id) AS count
    FROM generate_series(CURRENT_DATE - 29, CURRENT_DATE, INTERVAL '1 day') AS days(day)
    LEFT JOIN public.thai_english_playland_lesson_progress p
      ON p.completed_at::date = days.day::date
    GROUP BY days.day
    ORDER BY days.day ASC;
  `;

  // Peak activity periods: each learner-lesson record counted at its latest update.
  const hourlyActivityResult = await db`
    SELECT
      EXTRACT(HOUR FROM updated_at) as hour,
      COUNT(*) as activity_count
    FROM public.thai_english_playland_lesson_progress
    WHERE updated_at >= NOW() - INTERVAL '30 days'
    GROUP BY EXTRACT(HOUR FROM updated_at)
    ORDER BY hour;
  `;

  // Players who played today / in the last 7 days / in the last 30 days.
  const activePlayersResult = await db`
    SELECT
      COUNT(DISTINCT user_id) FILTER (WHERE day = CURRENT_DATE) AS today,
      COUNT(DISTINCT user_id) FILTER (WHERE day >= CURRENT_DATE - 6) AS week,
      COUNT(DISTINCT user_id) FILTER (WHERE day >= CURRENT_DATE - 29) AS month
    FROM (${playerDays()}) d;
  `;

  // Returning players: played on two or more different days.
  const returningResult = await db`
    SELECT
      COUNT(*) FILTER (WHERE days >= 2) AS returning_players,
      COUNT(*) FILTER (WHERE days = 1) AS one_day_players,
      COUNT(*) AS players
    FROM (
      SELECT user_id, COUNT(DISTINCT day) AS days
      FROM (${playerDays()}) d
      GROUP BY user_id
    ) per_user;
  `;

  const returningPlayers = Number(returningResult[0]?.returning_players || 0);
  const players = Number(returningResult[0]?.players || 0);

  // Every playable lesson, in curriculum order, with how many learners tried and finished it.
  const lessonPopularity = curriculumZones.flatMap((zone) =>
    zone.lessons
      .filter((lesson) => lesson.href)
      .map((lesson) => {
        const rows = lessonProgress.filter((row) => row.lesson_id === lesson.id);
        return {
          id: lesson.id,
          number: lesson.number,
          title: lesson.title,
          icon: lesson.icon,
          zoneTitle: zone.title,
          zoneIcon: zone.icon,
          players: rows.length,
          completed: rows.filter((row) => row.completed).length,
          correct: rows.reduce((sum, row) => sum + Number(row.correct_answers || 0), 0),
          wrong: rows.reduce((sum, row) => sum + Number(row.wrong_answers || 0), 0),
        };
      }),
  );

  // Players per country (from their last visit); the rest are counted as unknown.
  const userCountries = await getUserCountries();
  const countryCounts = new Map<string, number>();
  for (const country of userCountries.values()) {
    countryCounts.set(country, (countryCounts.get(country) ?? 0) + 1);
  }
  const knownCountryPlayers = [...countryCounts.values()].reduce((sum, count) => sum + count, 0);

  return NextResponse.json({
    ok: true,
    data: {
      // Every curriculum zone is listed, even when nobody has played it yet.
      zoneProgress: curriculumZones.map((zone) => {
        const ids = new Set(zone.lessons.map((lesson) => lesson.id));
        const rows = lessonProgress.filter((row) => ids.has(row.lesson_id));
        return {
          id: zone.id,
          title: zone.title,
          icon: zone.icon,
          theme: zoneThemeGames[zone.id],
          playableLessons: zone.lessons.filter((lesson) => lesson.href).length,
          learners: new Set(rows.map((row) => row.user_id)).size,
          quizAttempts: rows.reduce((sum, row) => sum + Number(row.quiz_attempts || 0), 0),
          started: rows.length,
          completed: rows.filter((row) => row.completed).length,
        };
      }),
      totalUsers,
      dailyUsers: dailyUsersResult.map((row) => ({
        date: row.date,
        count: Number(row.count),
      })),
      weeklyUsers: weeklyUsersResult.map((row) => ({
        weekStart: row.week_start,
        count: Number(row.count),
      })),
      monthlyUsers: monthlyUsersResult.map((row) => ({
        monthStart: row.month_start,
        count: Number(row.count || 0),
      })),
      activePlayers: {
        today: Number(activePlayersResult[0]?.today || 0),
        week: Number(activePlayersResult[0]?.week || 0),
        month: Number(activePlayersResult[0]?.month || 0),
      },
      lessonPopularity,
      countries: {
        list: [...countryCounts]
          .map(([code, players]) => ({ code, players }))
          .sort((a, b) => b.players - a.players || a.code.localeCompare(b.code)),
        unknown: Math.max(totalUsers - knownCountryPlayers, 0),
      },
      engagementMetrics: {
        avgQuizAttempts: Number(
          engagementMetricsResult[0]?.avg_quiz_attempts || 0,
        ),
        avgCorrectAnswers: Number(
          engagementMetricsResult[0]?.avg_correct_answers || 0,
        ),
        avgWrongAnswers: Number(
          engagementMetricsResult[0]?.avg_wrong_answers || 0,
        ),
        avgMovesEarned: Number(
          engagementMetricsResult[0]?.avg_moves_earned || 0,
        ),
        avgSuccessRate: Number(
          engagementMetricsResult[0]?.avg_success_rate || 0,
        ),
      },
      mostActiveUsers: mostActiveUsersResult.map((row) => ({
        username: row.username,
        country: userCountries.get(Number(row.id)) ?? null,
        totalAttempts: Number(row.total_attempts || 0),
        totalCorrect: Number(row.total_correct || 0),
        totalWrong: Number(row.total_wrong || 0),
        totalMoves: Number(row.total_moves || 0),
      })),
      dailyCompletions: dailyCompletionsResult.map((row) => ({
        date: row.date,
        count: Number(row.count || 0),
      })),
      activityOverTime: {
        dailyLessonUsers: dailyLessonUsersResult.map((row) => ({
          date: row.date,
          count: Number(row.count || 0),
        })),
        lessonActivityTrackingStart:
          dailyLessonUsersResult[0]?.tracking_started_at || null,
        hourlyActivity: hourlyActivityResult.map((row) => ({
          hour: Number(row.hour || 0),
          activityCount: Number(row.activity_count || 0),
        })),
        returning: {
          returningPlayers,
          oneDayPlayers: Number(returningResult[0]?.one_day_players || 0),
          players,
          returnRate: players > 0 ? (returningPlayers / players) * 100 : 0,
        },
      },
    },
  });
}
