import { NextResponse } from "next/server";
import { db } from "@/app/_lib/server/db";
import { getCurrentSessionUser } from "@/app/_lib/server/auth";
import { evaluateProgressAchievements } from "@/app/_lib/server/achievements";
import { curriculumZones, getPlayableLessons } from "@/app/_games/curriculum";
import type { GameMode } from "@/app/api/progress/route";

type DevAction = "unlock-all" | "complete-all";

const GAME_MODES: GameMode[] = ["starter", "maze", "casino", "pattaya"];

/** Higher than any zone's lesson count; the stats footer clamps it to "N/N". */
const ALL_UNLOCKED = 99;

/**
 * Development-only shortcuts for testing, shown in Settings outside production.
 *
 * - "unlock-all": raises every game mode's unlocked_lessons counter (the "Unlocked N/N"
 *   footer stat; Starter games raise it one lesson at a time).
 * - "complete-all": marks every playable lesson completed in lesson_progress, then
 *   evaluates achievements the same way a real lesson finish does.
 *
 * "Reset All Progress" in Settings undoes both (achievements already earned stay).
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  }

  const user = await getCurrentSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Not authenticated." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { action?: DevAction };
  if (body.action !== "unlock-all" && body.action !== "complete-all") {
    return NextResponse.json({ ok: false, error: "Invalid action." }, { status: 400 });
  }

  try {
    if (body.action === "unlock-all") {
      await db.unsafe(
        `INSERT INTO public.thai_english_playland_user_progress AS p (user_id, game_mode, unlocked_lessons)
         SELECT $1, mode, $2 FROM unnest($3::text[]) AS mode
         ON CONFLICT (user_id, game_mode) DO UPDATE SET
           unlocked_lessons = GREATEST(p.unlocked_lessons, EXCLUDED.unlocked_lessons),
           updated_at = NOW();`,
        [user.id, ALL_UNLOCKED, GAME_MODES],
      );
      return NextResponse.json({ ok: true });
    }

    const lessonIds = curriculumZones.flatMap(getPlayableLessons).map((lesson) => lesson.id);
    await db.unsafe(
      `INSERT INTO public.thai_english_playland_lesson_progress AS p (user_id, lesson_id, completed_at)
       SELECT $1, lesson_id, NOW() FROM unnest($2::text[]) AS lesson_id
       ON CONFLICT (user_id, lesson_id) DO UPDATE SET
         completed_at = COALESCE(p.completed_at, EXCLUDED.completed_at),
         updated_at = NOW();`,
      [user.id, lessonIds],
    );
    const newAchievements = await evaluateProgressAchievements(user.id);
    return NextResponse.json({ ok: true, completed: lessonIds.length, newAchievements });
  } catch (err) {
    console.error("POST /api/dev/progress: Database error:", err);
    return NextResponse.json({ ok: false, error: "Database error." }, { status: 500 });
  }
}
