'use client';

import { getLessonByHref, getProgressModeForLesson } from '@/app/_games/curriculum';
import { announceAchievementsFrom } from '@/app/_lib/client/achievementEvents';
import {
  recordAnswer as recordStreakAnswer,
  reportPerfectIfFlawless,
  resetStreak,
} from '@/app/_lib/client/quizStreak';

export type ProgressDelta = {
  unlocked_lessons?: number;
  correct_answers?: number;
  wrong_answers?: number;
  quiz_attempts?: number;
  total_moves_earned?: number;
  completed?: boolean;
};

/**
 * Adds increments to the user's stored progress (server applies them atomically).
 * They count for this page's lesson and for its zone's totals; the zone comes from the
 * lesson, so a game can't file its answers under another zone. Outside a lesson page
 * nothing is saved.
 */
export async function saveProgressDelta(delta: ProgressDelta = {}): Promise<void> {
  const lesson = getLessonByHref(window.location.pathname);
  if (!lesson) {
    console.error('Progress not saved: this page is not a lesson.');
    return;
  }
  // Finishing a lesson without a single wrong answer earns "Flawless" (sent once per visit).
  if (delta.completed === true) reportPerfectIfFlawless();
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ game_mode: getProgressModeForLesson(lesson.id), lesson_id: lesson.id, delta: true, ...delta }),
    });
    if (!res.ok && res.status !== 401) {
      console.error('Failed to save progress:', res.status);
    } else if (res.ok) {
      window.dispatchEvent(new Event('playland-progress-updated'));
      void announceAchievementsFrom(res);
    }
  } catch (err) {
    console.error('Error saving progress:', err);
  }
}

/**
 * Records one answered question: bumps correct or wrong, plus attempts, and feeds the
 * in-a-row tracker (On Fire / Unstoppable / Legendary / Comeback Kid achievements).
 * Games that call quizStreak.recordAnswer themselves must not also call this.
 */
export function recordAnswer(isCorrect: boolean): void {
  recordStreakAnswer(isCorrect);
  void saveProgressDelta({
    correct_answers: isCorrect ? 1 : 0,
    wrong_answers: isCorrect ? 0 : 1,
    quiz_attempts: 1,
  });
}

/**
 * Records that a lesson was opened so partial plays still show as activity,
 * and starts a fresh in-a-row count for this lesson visit.
 */
export function pingLessonOpen(): void {
  resetStreak();
  void saveProgressDelta();
}
