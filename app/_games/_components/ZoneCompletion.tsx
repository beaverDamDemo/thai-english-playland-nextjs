'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import styles from '../../../styles/map.module.css';
import { isLessonUnlocked, type CurriculumLesson, type CurriculumZone, type LessonAccess } from '../curriculum';
import { fetchLessonAccess } from '@/app/_lib/client/lessonAccess';

type CompletionState = {
  /** Ids of lessons this learner has completed; null while loading. */
  completedIds: ReadonlySet<string> | null;
  /** Everything lesson locks need; null while loading. */
  access: LessonAccess | null;
  error: boolean;
};

const CompletionContext = createContext<CompletionState>({ completedIds: null, access: null, error: false });

/** Loads the learner's lesson progress once and shares it with the pins and the footer. */
export function ZoneCompletionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CompletionState>({ completedIds: null, access: null, error: false });

  useEffect(() => {
    let controller = new AbortController();
    async function load() {
      controller.abort();
      controller = new AbortController();
      try {
        const access = await fetchLessonAccess(controller.signal);
        setState({ completedIds: access.completed, access, error: false });
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Failed to load lesson progress:', err);
        setState((current) => ({ ...current, error: true }));
      }
    }
    void load();
    // Refresh if progress is saved while this page is open (e.g. from another tab's lesson).
    window.addEventListener('playland-progress-updated', load);
    return () => {
      controller.abort();
      window.removeEventListener('playland-progress-updated', load);
    };
  }, []);

  return <CompletionContext.Provider value={state}>{children}</CompletionContext.Provider>;
}

export function useZoneCompletion(): CompletionState {
  return useContext(CompletionContext);
}

/**
 * Whether a lesson is open to play. Until progress has loaded nothing shows as locked
 * (no lock flicker for returning learners), and a failed load leaves everything open,
 * like LessonLockGuard does on the lesson page.
 */
export function useLessonUnlocked(zone: CurriculumZone, lesson: CurriculumLesson): boolean {
  const { access } = useZoneCompletion();
  return access === null || isLessonUnlocked(zone, lesson, access);
}

/** The numbered lesson circle on a zone map, with a gold medal once the learner has finished it. */
export function LessonPinLink({
  zone,
  lesson,
  href,
  label,
  style,
}: {
  zone: CurriculumZone;
  lesson: CurriculumLesson;
  href: string;
  label: string;
  style: CSSProperties;
}) {
  const { completedIds } = useZoneCompletion();
  const finished = completedIds?.has(lesson.id) ?? false;
  const unlocked = useLessonUnlocked(zone, lesson);
  const number = lesson.number;

  if (!unlocked) {
    return (
      <span
        className={`${styles.locationPin} ${styles.curriculumLocationPin}`}
        aria-label={`${label} Locked: finish the lesson before it first.`}
        title="Locked: finish the lesson before it first."
        style={{ ...style, opacity: 0.6, cursor: 'not-allowed' }}
        role="img"
      >
        🔒
      </span>
    );
  }

  return (
    <Link
      href={href}
      className={`${styles.locationPin} ${styles.curriculumLocationPin} ${finished ? styles.pinFinished : ''}`}
      aria-label={finished ? `${label} You finished this lesson.` : label}
      title={finished ? 'You finished this lesson!' : undefined}
      style={style}
    >
      {number}
      {finished ? (
        <span className={styles.pinMedal} aria-hidden="true">
          ⭐
        </span>
      ) : null}
    </Link>
  );
}
