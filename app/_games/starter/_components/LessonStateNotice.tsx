'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { findLessonByHref, getZoneHref } from '@/app/_games/curriculum';
import { useZoneTheme } from '@/app/_lib/client/useZoneTheme';
import styles from './LessonStateNotice.module.css';

/** Shown while a lesson's saved progress loads; links back to the lesson's own zone. */
export function LessonStateLoading({ error }: { error: boolean }) {
  const zone = findLessonByHref(usePathname())?.zone;
  const theme = useZoneTheme();
  return (
    <main className={styles.notice} role={error ? 'alert' : 'status'} data-game={theme}>
      {error ? (
        <p>Could not load your progress. Please reload this page. · โหลดความคืบหน้าไม่สำเร็จ กรุณาโหลดหน้านี้ใหม่</p>
      ) : (
        <p>Loading your progress... · กำลังโหลดความคืบหน้า...</p>
      )}
      <Link href={zone ? getZoneHref(zone) : '/'}>
        Back to {zone?.title ?? 'the map'} · กลับไปหน้าบทเรียน
      </Link>
    </main>
  );
}

export function LessonStateSaveError({ retry }: { retry: () => void }) {
  const theme = useZoneTheme();
  return (
    <div className={styles.notice} role="alert" data-game={theme}>
      <p>Progress could not be saved. Try again, or reload if progress was reset. · บันทึกความคืบหน้าไม่สำเร็จ ลองอีกครั้งหรือโหลดหน้าใหม่</p>
      <button type="button" onClick={retry}>Try saving again · ลองบันทึกอีกครั้ง</button>
    </div>
  );
}
