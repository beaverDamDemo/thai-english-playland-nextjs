'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  findLessonByHref,
  getPreviousPlayableLesson,
  getZoneHref,
  isLessonUnlocked,
  zoneThemeGames,
} from '../curriculum';
import { fetchLessonAccess } from '@/app/_lib/client/lessonAccess';
import styles from '../../../styles/map.module.css';

/**
 * Keeps locked lessons closed when opened by URL (the zone maps already hide their Play
 * button). A zone's first lesson, zone maps and "coming soon" pages render at once; other
 * lessons wait for the learner's progress. If progress can't load, the lesson opens:
 * a network hiccup should never block a learner.
 */
export default function LessonLockGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const found = findLessonByHref(pathname);
  const previous = found ? getPreviousPlayableLesson(found.zone, found.lesson) : undefined;
  const needsCheck = Boolean(found && previous);
  const [result, setResult] = useState<{ pathname: string; unlocked: boolean } | null>(null);

  useEffect(() => {
    if (!found || !needsCheck) return;
    const controller = new AbortController();
    fetchLessonAccess(controller.signal)
      .then((access) => setResult({ pathname, unlocked: isLessonUnlocked(found.zone, found.lesson, access) }))
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Lesson lock check failed; opening the lesson:', err);
        setResult({ pathname, unlocked: true });
      });
    return () => controller.abort();
    // found is derived from pathname.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, needsCheck]);

  if (!found || !previous) return children;
  if (result?.pathname !== pathname) {
    return (
      <main className={styles.mazePage} aria-busy="true">
        <p className={styles.curriculumPlaceholderPage} role="status">
          Loading lesson…
        </p>
      </main>
    );
  }
  if (result.unlocked) return children;

  const { zone, lesson } = found;
  return (
    <main className={styles.mazePage}>
      <header className={styles.pageHeader} data-game={zoneThemeGames[zone.id]}>
        <h1 className={styles.appTitle}>
          🔒 Lesson {lesson.number}: {lesson.title}
        </h1>
      </header>
      <section className={styles.curriculumPlaceholderPage}>
        <p>
          This lesson is locked. Finish Lesson {previous.number}: {previous.title} first.
          <br />
          <span lang="th">บทเรียนนี้ยังล็อกอยู่ เรียนบทที่ {previous.number} ให้จบก่อน</span>
        </p>
        <Link href={previous.href!}>▶ Play Lesson {previous.number}</Link>
        <Link href={getZoneHref(zone)}>Back to {zone.title}</Link>
      </section>
    </main>
  );
}
