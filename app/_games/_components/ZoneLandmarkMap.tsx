'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { useZoneCompletion } from './ZoneCompletion';
import {
  getPreviousPlayableLesson,
  isLessonUnlocked,
  lessonStatusIcons,
  lessonStatusLabels,
  type CurriculumZone,
  type LandmarkMap,
} from '../curriculum';
import styles from './ZoneLandmarkMap.module.css';

const devStatusClasses = {
  done: styles.devStatusDone,
  change: styles.devStatusChange,
  blank: styles.devStatusBlank,
} as const;

/**
 * A zone map where each landmark in the picture is the button for one lesson.
 * The picture keeps its own shape (no cropping), so the tap areas stay on their
 * landmarks on every screen. Tapping a landmark opens a card with a Play button.
 */
export default function ZoneLandmarkMap({ zone, map }: { zone: CurriculumZone; map: LandmarkMap }) {
  const { completedIds, access, error } = useZoneCompletion();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const spotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const playRef = useRef<HTMLAnchorElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const hasScrolled = useRef(false);
  const titleId = useId();

  const lessons = zone.lessons.slice(0, map.spots.length);
  const loaded = completedIds !== null;
  const isFinished = (lessonId: string) => completedIds?.has(lessonId) ?? false;
  // Locks show only once progress has loaded (and never after a failed load).
  const isLocked = (index: number) => access !== null && !isLessonUnlocked(zone, lessons[index], access);
  // The next lesson to play: the first playable one along the path that isn't finished.
  const nextIndex = loaded ? lessons.findIndex((lesson) => lesson.href && !completedIds.has(lesson.id)) : -1;

  // Once progress is known, bring the next lesson into view (lesson 1 is at the bottom).
  // When every lesson is finished, stay at the top.
  useEffect(() => {
    if (hasScrolled.current || (!loaded && !error)) return;
    hasScrolled.current = true;
    if (loaded && nextIndex < 0) return;
    const target = spotRefs.current[Math.max(0, nextIndex)];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [loaded, error, nextIndex]);

  // Closing hands focus back to the landmark that opened the card.
  const close = useCallback(() => {
    if (openIndex !== null) spotRefs.current[openIndex]?.focus({ preventScroll: true });
    setOpenIndex(null);
  }, [openIndex]);

  // While the card is open: Escape closes it, and focus starts on its main button.
  useEffect(() => {
    if (openIndex === null) return;
    (playRef.current ?? closeRef.current)?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIndex, close]);

  const openLesson = openIndex === null ? null : lessons[openIndex];
  const openSpot = openIndex === null ? null : map.spots[openIndex];
  const openColor = openIndex === null ? undefined : zone.mapPoints[openIndex]?.color;
  const openFinished = openLesson ? isFinished(openLesson.id) : false;
  const openLocked = openIndex !== null && isLocked(openIndex);
  const openNeeds = openLocked && openLesson ? getPreviousPlayableLesson(zone, openLesson) : undefined;

  return (
    <>
      <div className={styles.mapArea}>
      <div
        className={styles.map}
        style={{ aspectRatio: `${map.width} / ${map.height}` }}
      >
        <Image
          src={map.image}
          alt={`Map of ${zone.title}`}
          fill
          priority
          sizes="(max-width: 560px) 100vw, 520px"
          className={styles.image}
        />

        {lessons.map((lesson, index) => {
          const spot = map.spots[index];
          const color = zone.mapPoints[index]?.color ?? '#173e78';
          const finished = isFinished(lesson.id);
          const playable = Boolean(lesson.href);
          const locked = isLocked(index);
          const badgeClass = finished
            ? styles.badgeFinished
            : !playable
              ? styles.badgeSoon
              : locked
                ? styles.badgeLocked
                : index === nextIndex
                  ? styles.badgeNext
                  : '';

          return (
            <button
              key={lesson.id}
              type="button"
              ref={(element) => {
                spotRefs.current[index] = element;
              }}
              className={`${styles.spot} ${openIndex === index ? styles.spotSelected : ''}`}
              style={{
                left: `${spot.left}%`,
                top: `${spot.top}%`,
                width: `${spot.width}%`,
                height: `${spot.height}%`,
              }}
              aria-label={`Lesson ${lesson.number}: ${lesson.title}, at ${spot.name}.${
                finished ? ' You finished this lesson.' : !playable ? ' Coming soon.' : locked ? ' Locked.' : ''
              }`}
              aria-haspopup="dialog"
              onClick={() => setOpenIndex(index)}
            >
              {/* Inside the button so a tap on the badge opens this lesson too. Its
                  position is converted from map % to % of this tap area. */}
              <span
                className={`${styles.badge} ${badgeClass}`}
                style={
                  {
                    left: `${((spot.badgeLeft - spot.left) / spot.width) * 100}%`,
                    top: `${((spot.badgeTop - spot.top) / spot.height) * 100}%`,
                    '--badge-color': color,
                  } as CSSProperties
                }
                aria-hidden="true"
              >
                {finished ? '⭐' : locked ? '🔒' : lesson.number}
              </span>
            </button>
          );
        })}
      </div>

      {/* Developer notes (temporary): each lesson's build status, beside the map at the
          height of its landmark. Only on wide screens, in the empty space next to the map. */}
      {lessons.map((lesson, index) => {
        const spot = map.spots[index];
        const onLeft = spot.left + spot.width / 2 < 50;
        return (
          <p
            key={lesson.id}
            className={`${styles.devStatus} ${onLeft ? styles.devStatusLeft : styles.devStatusRight} ${devStatusClasses[lesson.status]}`}
            style={{ top: `${spot.top + spot.height / 2}%` }}
            aria-hidden="true"
          >
            <span className={styles.devStatusChip}>
              {lessonStatusIcons[lesson.status]} {lessonStatusLabels[lesson.status]}
            </span>
            <span className={styles.devStatusLesson}>
              {lesson.number}. {lesson.title}
            </span>
          </p>
        );
      })}
      </div>

      {openLesson && openSpot ? (
        <div className={styles.backdrop} onClick={close}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className={styles.sheet}
            style={{ '--sheet-color': openColor ?? '#173e78' } as CSSProperties}
            onClick={(event) => event.stopPropagation()}
          >
            <span className={styles.handle} aria-hidden="true" />
            <button
              type="button"
              ref={closeRef}
              className={styles.closeButton}
              onClick={close}
              aria-label="Close"
            >
              ✕
            </button>

            <p className={styles.place}>📍 {openSpot.name}</p>
            <p className={styles.lessonNumber}>
              Lesson {openLesson.number} · <span lang="th">บทที่ {openLesson.number}</span>
            </p>
            <h2 id={titleId} className={styles.title}>
              {openLesson.title}
            </h2>
            <p className={styles.activity}>
              <span aria-hidden="true">{openLesson.icon}</span> {openLesson.activity}
            </p>
            <p className={styles.description}>{openLesson.description}</p>

            {openFinished ? (
              <p className={styles.finished}>
                ⭐ You finished this lesson! · <span lang="th">เรียนจบแล้ว!</span>
              </p>
            ) : null}

            {openLocked ? (
              <p className={styles.locked}>
                🔒 Finish Lesson {openNeeds?.number}{openNeeds ? `: ${openNeeds.title}` : ''} to unlock this lesson.
                <span lang="th" className={styles.lockedThai}>
                  เรียนบทที่ {openNeeds?.number} ให้จบก่อน เพื่อปลดล็อกบทนี้
                </span>
              </p>
            ) : openLesson.href ? (
              <Link ref={playRef} href={openLesson.href} className={styles.playButton}>
                {openFinished ? 'Play again' : 'Play'} ▶{' '}
                <span lang="th" className={styles.playThai}>
                  {openFinished ? 'เล่นอีกครั้ง' : 'เล่นเลย'}
                </span>
              </Link>
            ) : (
              <p className={styles.soon}>
                Coming soon · <span lang="th">เร็ว ๆ นี้</span>
              </p>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
