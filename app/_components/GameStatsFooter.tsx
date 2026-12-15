'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getLessonByHref, getProgressModeForLesson } from '@/app/_games/curriculum';
import GameFooter, { type FooterGame } from './GameFooter';
import { useZoneTheme } from '@/app/_lib/client/useZoneTheme';
import styles from './GameFooter.module.css';

type Progress = {
  unlocked_lessons: number;
  correct_answers: number;
  wrong_answers: number;
  quiz_attempts: number;
  total_moves_earned: number;
};

type LessonProgress = Omit<Progress, 'unlocked_lessons'> & {
  lesson_id: string;
  completed_at: string | null;
};

/**
 * GameFooter filled with the player's saved numbers (loaded on mount): for this page's
 * lesson on a lesson page, otherwise the zone totals for `game`. The colour is the lesson's
 * zone colour; `game` only sets it outside lesson pages.
 */
export default function GameStatsFooter({
  game,
  totalLessons,
  sticky = true,
}: {
  game: FooterGame;
  totalLessons: number;
  sticky?: boolean;
}) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress | null>(null);
  const [loadError, setLoadError] = useState(false);
  const pathname = usePathname();
  const lesson = getLessonByHref(pathname);
  const mode = lesson ? getProgressModeForLesson(lesson.id) : game;
  const theme = useZoneTheme() ?? game;

  useEffect(() => {
    let active = true;
    let requestId = 0;
    const loadProgress = () => {
      const currentRequest = ++requestId;
      return fetch('/api/progress')
      .then((response) => {
        if (!response.ok) throw new Error(`Progress request failed: ${response.status}`);
        return response.json();
      })
      .then((data: { ok?: boolean; progress?: Record<string, Progress>; lessons?: LessonProgress[] }) => {
        if (!data.ok || !mode || !data.progress?.[mode] || !Array.isArray(data.lessons)) {
          throw new Error('Invalid progress response');
        }
        if (active && requestId === currentRequest) {
          setProgress(data.progress[mode]);
          setLessonProgress(data.lessons.find((entry) => entry.lesson_id === lesson?.id) ?? null);
          setLoadError(false);
        }
      })
      .catch((error) => {
        console.error('Failed to load lesson progress:', error);
        if (active && requestId === currentRequest) setLoadError(true);
      });
    };
    void loadProgress();
    window.addEventListener('playland-progress-updated', loadProgress);
    return () => {
      active = false;
      window.removeEventListener('playland-progress-updated', loadProgress);
    };
  }, [mode, lesson?.id]);

  const p = lesson ? lessonProgress : progress;
  return (
    <div className={sticky ? styles.sticky : undefined}>
      <GameFooter
        game={theme}
        stats={loadError ? [{ label: 'Progress', value: 'Unavailable' }] : !progress ? [{ label: 'Progress', value: 'Loading' }] : [
          { label: 'Correct', value: p?.correct_answers ?? 0 },
          { label: 'Wrong', value: p?.wrong_answers ?? 0 },
          ...(lesson ? [{
            label: 'Completed',
            value: lessonProgress?.completed_at ? 'Yes' : 'No',
          }] : [{
            label: 'Unlocked',
            value: `${Math.min(totalLessons, progress?.unlocked_lessons ?? 1)}/${totalLessons}`,
          }]),
          { label: 'Attempts', value: p?.quiz_attempts ?? 0 },
          { label: 'Moves', value: p?.total_moves_earned ?? 0 },
        ]}
      />
    </div>
  );
}
