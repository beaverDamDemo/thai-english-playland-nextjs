import CurriculumLessonPlaceholder from '@/app/_games/_components/CurriculumLessonPlaceholder';
import { getCurriculumZone, getZoneHref, zoneThemeGames } from '@/app/_games/curriculum';

const zone = getCurriculumZone('everyday-vocabulary')!;
const lesson = zone.lessons.find((item) => item.id === 'weather')!;

export default function Page() {
  return (
    <CurriculumLessonPlaceholder
      zoneTitle={zone.title}
      zoneHref={getZoneHref(zone)}
      lessonNumber={lesson.number}
      lessonTitle={lesson.title}
      theme={zoneThemeGames[zone.id]}
    />
  );
}
