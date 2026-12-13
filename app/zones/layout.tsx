import type { ReactNode } from 'react';
import LessonLockGuard from '@/app/_games/_components/LessonLockGuard';

/** Every zone map and lesson page: locked lessons show a "locked" screen instead of the game. */
export default function ZonesLayout({ children }: { children: ReactNode }) {
  return <LessonLockGuard>{children}</LessonLockGuard>;
}
