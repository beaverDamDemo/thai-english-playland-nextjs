'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={6}
      lessonTitle="Family Members"
      Quiz={Quiz}
      returnHref="/zones/chiang-mai"
      returnLabel="Return to Chiang Mai"
    />
  );
}
