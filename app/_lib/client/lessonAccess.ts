import { DEV_UNLOCK_ALL, type LessonAccess } from '@/app/_games/curriculum';

type ProgressResponse = {
  ok: boolean;
  progress?: Record<string, { unlocked_lessons: number }>;
  lessons?: Array<{ lesson_id: string; completed_at: string | null }>;
};

/** Loads what lesson locks need from GET /api/progress. Throws when the request fails. */
export async function fetchLessonAccess(signal?: AbortSignal): Promise<LessonAccess> {
  const response = await fetch('/api/progress', { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`Progress request failed: ${response.status}`);
  const data = (await response.json()) as ProgressResponse;
  if (!data.ok || !Array.isArray(data.lessons)) throw new Error('Invalid progress response');
  return {
    completed: new Set(data.lessons.filter((lesson) => lesson.completed_at).map((lesson) => lesson.lesson_id)),
    started: new Set(data.lessons.map((lesson) => lesson.lesson_id)),
    unlockAll: Object.values(data.progress ?? {}).some((mode) => mode.unlocked_lessons >= DEV_UNLOCK_ALL),
  };
}
