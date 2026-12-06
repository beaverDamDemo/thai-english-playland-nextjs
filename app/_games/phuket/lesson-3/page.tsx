'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={3}
      lessonTitle="Place Prepositions"
      Quiz={Quiz}
      returnHref="/zones/phuket"
      returnLabel="Return to Phuket"
    />
  );
}
