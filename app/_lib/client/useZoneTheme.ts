'use client';

import { usePathname } from 'next/navigation';
import { findLessonByHref, zoneThemeGames } from '@/app/_games/curriculum';
import type { FooterTheme } from '@/app/_components/GameFooter';

/**
 * The colour theme ([data-game] value) of the zone this lesson page belongs to, so a
 * lesson's header and stats bar match its zone map even when its code started out in
 * another zone. Undefined outside lesson pages.
 */
export function useZoneTheme(): FooterTheme | undefined {
  const found = findLessonByHref(usePathname());
  return found ? zoneThemeGames[found.zone.id] : undefined;
}
