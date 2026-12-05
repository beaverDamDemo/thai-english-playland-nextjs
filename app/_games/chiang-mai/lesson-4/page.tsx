'use client';

import Quiz from './Quiz';
import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={2}
      Quiz={Quiz}
      returnHref="/zones/chiang-mai"
      returnLabel="Return to Chiang Mai"
    />
  );
}
