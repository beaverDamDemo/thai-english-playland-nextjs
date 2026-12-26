'use client';

import { usePathname } from 'next/navigation';
import pkg from '../../package.json';
import { getZoneBySlug, zoneThemeGames } from '../_games/curriculum';
import styles from './AppFooter.module.css';
import { getSiteTheme } from './siteChrome';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Fixed UTC formatting keeps server and client output identical.
function formatBuildTime(iso: string | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

// Zone pages and their lessons (/zones/<slug>/...) use the zone's colour theme;
// Home, Settings, stats pages and Lesson Content use their own page theme.
// Any other address is the 404 page, which uses the coral "home" theme like its header.
// The sign-up / log-in page keeps the plain strip (it has its own background).
function gameFromPath(pathname: string | null): string | undefined {
  const match = pathname?.match(/^\/zones\/([^/]+)/);
  const zone = match ? getZoneBySlug(match[1]) : undefined;
  if (zone) return zoneThemeGames[zone.id];
  if (['/register', '/forgot-password', '/reset-password'].includes(pathname ?? '')) return undefined;
  return getSiteTheme(pathname) ?? 'home';
}

export default function AppFooter() {
  const game = gameFromPath(usePathname());
  const buildTime = formatBuildTime(process.env.NEXT_PUBLIC_BUILD_TIME);

  return (
    <footer
      className={`${styles.appFooter} ${game ? styles.game : ''}`}
      data-game={game}
    >
      <span className={styles.version}>
        <span aria-hidden="true">🎈</span>v{pkg.version}
        {buildTime ? ` · built ${buildTime}` : ''}
      </span>
    </footer>
  );
}
