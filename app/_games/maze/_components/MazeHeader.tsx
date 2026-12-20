'use client';

import Link from 'next/link';
import Image from 'next/image';
import type { CSSProperties } from 'react';
import styles from './MazeHeader.module.css';
import MusicToggle from '../../../_components/MusicToggle';
import type { FooterTheme } from '@/app/_components/GameFooter';
import { useZoneTheme } from '@/app/_lib/client/useZoneTheme';

export type HeaderGame = FooterTheme;

export default function MazeHeader({
  score,
  title,
  scale = 1,
  backHref = '/zones/chiang-mai',
  game = 'maze',
}: {
  score: number;
  title: string;
  scale?: number;
  backHref?: string;
  /** Colour outside lesson pages; on a lesson page the zone's colour is used. */
  game?: HeaderGame;
}) {
  void score;
  const theme = useZoneTheme() ?? game;

  return (
    <header
      className={styles.header}
      data-game={theme}
      style={
        {
          '--header-control-size': `${Math.max(45 / Math.min(scale, 1), 48 / scale)}px`,
          '--header-scale': scale,
        } as CSSProperties
      }
    >
      <Link href={backHref} className={styles.backArrow}>
        <Image
          src="/assets/tinified/back.png"
          alt="Home"
          width={34}
          height={34}
        />
      </Link>
      <h1 className={styles.title}>{title}</h1>
      <MusicToggle />
    </header>
  );
}
