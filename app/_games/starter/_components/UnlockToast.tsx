'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getNextLesson } from '@/app/_games/curriculum';
import styles from './UnlockToast.module.css';

const VISIBLE_MS = 4500;

/** Number of the lesson that finishing this page's lesson unlocks (undefined after the zone's last one). */
export function useNextLessonNumber(): number | undefined {
  return getNextLesson(usePathname())?.number;
}

/** "Lesson N unlocked!" for the next lesson in this page's zone; nothing after the zone's last lesson. */
export default function UnlockToast() {
  const [visible, setVisible] = useState(true);
  const nextLesson = useNextLessonNumber();

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setVisible(false), VISIBLE_MS);
    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!visible || nextLesson === undefined) return null;

  return (
    <div className={styles.toast} role="status">
      <span aria-hidden="true" className={styles.icon}>
        🔓
      </span>
      <span>
        Lesson {nextLesson} unlocked!
        <br />
        <span lang="th">ปลดล็อกบทเรียนที่ {nextLesson} แล้ว!</span>
      </span>
    </div>
  );
}
