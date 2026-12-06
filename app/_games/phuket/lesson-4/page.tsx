'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={4}
      lessonTitle="Pronouns (me / my, you / your)"
      Quiz={Quiz}
      returnHref="/zones/phuket"
      returnLabel="Return to Phuket"
    />
  );
}
