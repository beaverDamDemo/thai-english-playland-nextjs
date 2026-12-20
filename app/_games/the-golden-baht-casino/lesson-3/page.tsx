'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import { CASINO_LESSON_COUNT } from '@/app/_games/curriculum';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={3}
      lessonTitle="Forms of be (was / were)"
      Quiz={Quiz}
      returnHref="/zones/the-golden-baht-casino"
      returnLabel="Return to The Golden Baht Casino"
      game="casino"
      totalLessons={CASINO_LESSON_COUNT}
    />
  );
}
