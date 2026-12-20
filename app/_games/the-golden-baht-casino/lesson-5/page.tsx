'use client';

import Quiz from './Quiz';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { FC } from 'react';
import { casinoLessonThemes } from '../lessonMapConfig';
import { CASINO_LESSON_COUNT } from '../../curriculum';

const MazePageComponent = dynamic(
  () => import('../../maze/_components/MazePageComponent'),
  { ssr: false, loading: () => <div>Loading...</div> },
);

const CasinoLesson3Page: FC = () => {
  const [Scene, setScene] = useState<unknown>(null);

  useEffect(() => {
    let mounted = true;
    import('./scene').then((m) => {
      if (mounted) setScene(() => m.MazeScene);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const { color: themeColor, dark: themeColorDark } = casinoLessonThemes[3];
  const backgroundGradient =
    `linear-gradient(135deg, ${themeColor} 0%, ${themeColorDark} 100%)`;

  if (!Scene) return <div>Loading...</div>;

  const QuizWrapper = (props: Record<string, unknown>) => (
    <Quiz onComplete={() => {}} primaryColor={themeColor} {...props} />
  );

  return (
    <MazePageComponent
      MazeScene={Scene}
      Quiz={QuizWrapper}
      lessonNumber={5}
      lessonTitle="This / That / These / Those"
      themeColor={themeColor}
      themeColorDark={themeColorDark}
      backgroundGradient={backgroundGradient}
      totalLessons={CASINO_LESSON_COUNT}
      statsKey="englishCasinoStats"
      unlockedKey="englishCasinoUnlockedLessons"
      pendingUnlockKey="englishCasinoPendingUnlockLesson"
      backHref="/zones/the-golden-baht-casino"
      returnHref="/zones/the-golden-baht-casino"
      returnLabel="Return to The Golden Baht Casino"
    />
  );
};

const DynamicCasinoLesson3Page = dynamic(
  () => Promise.resolve(CasinoLesson3Page),
  {
    ssr: false,
  },
);

export default DynamicCasinoLesson3Page;
