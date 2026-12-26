'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import { PATTAYA_LESSON_COUNT } from '@/app/_games/curriculum';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={2}
      lessonTitle="Forms of be (was / were)"
      Quiz={Quiz}
      returnHref="/zones/pattaya"
      returnLabel="Return to Pattaya"
      game="pattaya"
      totalLessons={PATTAYA_LESSON_COUNT}
    />
  );
}
