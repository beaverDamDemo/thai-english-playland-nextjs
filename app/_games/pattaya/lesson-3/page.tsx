'use client';

import MazeLessonPage from '@/app/_games/maze/_components/MazeLessonPage';
import Quiz from './Quiz';

export default function Page() {
  return (
    <MazeLessonPage
      lessonNumber={3}
      lessonTitle="Future Forms (will / going to)"
      Quiz={Quiz}
      returnHref="/zones/pattaya"
      returnLabel="Return to Pattaya"
    />
  );
}
