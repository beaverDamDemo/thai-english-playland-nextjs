'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={6}
      lessonTitle="Telling Time"
      Quiz={Quiz}
      returnHref="/zones/chiang-mai"
      returnLabel="Return to Chiang Mai"
    />
  );
}
