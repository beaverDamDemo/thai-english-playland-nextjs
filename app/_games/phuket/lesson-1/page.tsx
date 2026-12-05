'use client';

import Quiz from './Quiz';
import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={9}
      Quiz={Quiz}
      returnHref="/zones/phuket"
      returnLabel="Return to Phuket"
    />
  );
}
