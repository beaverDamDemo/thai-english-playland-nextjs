'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { ComponentType, FC } from 'react';
import type { FooterGame } from '@/app/_components/GameFooter';
import { getMazeTheme, MAZE_COLUMNS, randomMazeTheme, type MazeThemeId } from '../mazeThemes';

const MazePageComponent = dynamic(() => import('./MazePageComponent'), {
  ssr: false,
  loading: () => <div>Loading...</div>,
});

type QuizComponent = ComponentType<{
  onComplete: (score: number, total: number) => void;
  primaryColor: string;
}>;

type Props = {
  /** Lesson number within its zone (used for the legacy unlock counter). */
  lessonNumber: number;
  lessonTitle: string;
  Quiz: QuizComponent;
  returnHref: string;
  returnLabel: string;
  /** The header and stats footer look (default: the maze look). */
  game?: FooterGame;
  /** How many lessons the zone has, for the footer's "unlocked N/M". */
  totalLessons?: number;
};

/**
 * A quiz lesson played on the shared maze. The maze opens in a random theme; the 🎲 button
 * on the maze swaps it for another one without restarting.
 */
const MazeLessonPage: FC<Props> = ({
  lessonNumber,
  lessonTitle,
  Quiz,
  returnHref,
  returnLabel,
  game,
  totalLessons,
}) => {
  const [Scene, setScene] = useState<unknown>(null);
  const [themeId, setThemeId] = useState<MazeThemeId>(() => randomMazeTheme());

  useEffect(() => {
    let mounted = true;
    import('./createMazeScene').then((m) => {
      if (mounted) setScene(() => m.createMazeScene());
    });
    return () => {
      mounted = false;
    };
  }, []);

  if (!Scene) return <div>Loading...</div>;

  const theme = getMazeTheme(themeId);

  return (
    <MazePageComponent
      MazeScene={Scene}
      Quiz={Quiz as unknown as ComponentType<Record<string, unknown>>}
      lessonNumber={lessonNumber}
      lessonTitle={lessonTitle}
      gameModeOverride={game}
      totalLessons={totalLessons}
      themeColor={theme.color}
      themeColorDark={theme.colorDark}
      backgroundGradient={theme.pageGradient}
      columns={MAZE_COLUMNS}
      backHref={returnHref}
      returnHref={returnHref}
      returnLabel={returnLabel}
      mazeTheme={themeId}
      mazeControl={
        <button
          type="button"
          onClick={() => setThemeId((current) => randomMazeTheme(current))}
          title="Change how the maze looks"
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            border: '2px solid rgba(255, 255, 255, 0.85)',
            backgroundColor: theme.colorDark,
            color: '#fff',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.35)',
          }}
        >
          🎲 {theme.emoji} {theme.name}
        </button>
      }
    />
  );
};

export default dynamic(() => Promise.resolve(MazeLessonPage), { ssr: false });
