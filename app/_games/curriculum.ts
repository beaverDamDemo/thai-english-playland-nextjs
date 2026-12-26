import type { FooterTheme } from '@/app/_components/GameFooter';

export type CurriculumZoneId =
  | 'starter'
  | 'everyday-vocabulary'
  | 'basic-grammar'
  | 'building-sentences'
  | 'verbs-communication';

export const zoneThemeGames: Record<CurriculumZoneId, FooterTheme> = {
  starter: 'starter',
  'everyday-vocabulary': 'maze',
  'basic-grammar': 'casino',
  'building-sentences': 'pattaya',
  'verbs-communication': 'pattaya-zone',
};

/**
 * Each zone keeps its own totals (correct, wrong, attempts, moves) in user_progress,
 * stored under this key. Starter, casino and pattaya keep their old keys so earlier
 * totals still count. Rows with the old "maze" key (Phuket, the maze quizzes and one
 * Chiang Mai lesson used to share it) stay in the database, but nothing writes to it.
 */
export const PROGRESS_MODES = ['starter', 'chiang-mai', 'casino', 'phuket', 'pattaya'] as const;
export type ProgressMode = (typeof PROGRESS_MODES)[number];

export const zoneProgressModes: Record<CurriculumZoneId, ProgressMode> = {
  starter: 'starter',
  'everyday-vocabulary': 'chiang-mai',
  'basic-grammar': 'casino',
  'building-sentences': 'phuket',
  'verbs-communication': 'pattaya',
};

export function isProgressMode(value: unknown): value is ProgressMode {
  return typeof value === 'string' && (PROGRESS_MODES as readonly string[]).includes(value);
}

export type CurriculumLesson = {
  id: string;
  number: number;
  title: string;
  activity: string;
  /** Emoji shown next to the activity name. */
  icon: string;
  /** One short sentence describing what the learner does in the game. */
  description: string;
  status: 'done' | 'change' | 'blank';
  /** Set only for lessons that have a playable game: /zones/<zone-slug>/lesson-<number> */
  href?: string;
};

/** Developer-facing lesson status (what still needs work), shown on the zone maps for now. */
export const lessonStatusLabels = {
  done: 'Done',
  change: 'Needs change',
  blank: 'Blank',
} as const;

export const lessonStatusIcons = {
  done: '✓',
  change: '✎',
  blank: '○',
} as const;

export type CurriculumZone = {
  id: CurriculumZoneId;
  /** URL segment: /zones/<slug> */
  slug: string;
  order: number;
  title: string;
  icon: string;
  description: string;
  lessons: CurriculumLesson[];
  mapPoints: Array<{ left: number; top: number; color: string }>;
  /** Illustrated map whose landmarks are the lesson buttons. Zones without one use mapPoints. */
  landmarkMap?: LandmarkMap;
};

/**
 * A landmark on an illustrated zone map. All numbers are % of the image's width (left,
 * width, badgeLeft) or height (top, height, badgeTop), so they stay on the same spot of
 * the picture at any screen size.
 */
export type LandmarkSpot = {
  /** Place name painted on the map's sign, e.g. "Elephant Sanctuary", or a simple name when the picture has no signs. */
  name: string;
  /** Tap area covering the landmark and its sign. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the lesson badge sits (centre), usually the top-right corner of the sign. */
  badgeLeft: number;
  badgeTop: number;
};

export type LandmarkMap = {
  image: string;
  /** Image size in pixels; sets the map's shape so nothing gets cropped. */
  width: number;
  height: number;
  /** One spot per lesson, in lesson order (follows the path on the picture). */
  spots: LandmarkSpot[];
};

export const curriculumZones: CurriculumZone[] = [
  {
    id: 'starter',
    slug: 'starter',
    order: 1,
    title: 'Starter',
    icon: '🌱',
    description: 'The easiest lessons for new learners.',
    mapPoints: [
      { left: 50, top: 82, color: '#173e78' },
      { left: 22, top: 67, color: '#F3C928' },
      { left: 72, top: 53, color: '#1FA8C9' },
      { left: 28, top: 38, color: '#6F8FA3' },
      { left: 68, top: 23, color: '#9B6BD1' },
      { left: 55, top: 5, color: '#F28C28' },
    ],
    // Lessons follow the path from the bottom of the map to the top. The picture has no
    // place signs, so the names are simple English words for beginners.
    landmarkMap: {
      image: '/assets/tinified/starter-zone-map.jpg',
      width: 1024,
      height: 1536,
      spots: [
        { name: 'Boat Pier', left: 52.7, top: 71, width: 46.9, height: 26.7, badgeLeft: 90.8, badgeTop: 72.9 },
        { name: 'Water Mill', left: 2, top: 69, width: 40, height: 19.5, badgeLeft: 36.1, badgeTop: 70.3 },
        { name: 'Thai Temple', left: 62, top: 42.6, width: 35.6, height: 24.4, badgeLeft: 92, badgeTop: 45.6 },
        { name: 'Golden Buddha', left: 2, top: 40.7, width: 43, height: 20.8, badgeLeft: 32.2, badgeTop: 44.3 },
        { name: 'Waterfall', left: 53.2, top: 24.4, width: 44.4, height: 17.9, badgeLeft: 85.9, badgeTop: 26.7 },
        { name: 'Thai House', left: 9.3, top: 21.5, width: 36.1, height: 18.2, badgeLeft: 41, badgeTop: 26 },
      ],
    },
    lessons: [
      { id: 'alphabet', number: 1, title: 'Alphabet', activity: 'Letter crane', icon: '🏗️', description: 'Drive a crane: lift the right letter pieces and build a surprise.', status: 'done', href: '/zones/starter/lesson-1' },
      { id: 'colors', number: 2, title: 'Colors', activity: 'Color quiz', icon: '🎨', description: 'Answer color questions to color in a picture. Each right color paints its part.', status: 'done', href: '/zones/starter/lesson-2' },
      { id: 'greetings', number: 3, title: 'Greetings', activity: 'Knock knock', icon: '🚪', description: 'Open the door and greet the animal friends who visit you all day.', status: 'done', href: '/zones/starter/lesson-3' },
      { id: 'animals', number: 4, title: 'Animals', activity: 'Animal pipes', icon: '🐾', description: 'Rotate pipe pieces to connect each animal to its name.', status: 'done', href: '/zones/starter/lesson-4' },
      { id: 'body-parts', number: 5, title: 'Body Parts', activity: 'Body builder', icon: '👾', description: 'Build a funny monster by adding the right body parts.', status: 'done', href: '/zones/starter/lesson-5' },
      { id: 'numbers', number: 6, title: 'Numbers', activity: 'Number game', icon: '🧲', description: 'Pick the right number to stack magnet pieces into a toy.', status: 'done', href: '/zones/starter/lesson-6' },
    ],
  },
  {
    id: 'everyday-vocabulary',
    slug: 'chiang-mai',
    order: 2,
    title: 'Chiang Mai',
    icon: '🐘',
    description: 'Useful words for everyday life.',
    mapPoints: [
      { left: 50, top: 82, color: '#4CAF50' },
      { left: 22, top: 67, color: '#E91E63' },
      { left: 72, top: 53, color: '#3F51B5' },
      { left: 28, top: 38, color: '#F44336' },
      { left: 68, top: 23, color: '#FF9800' },
      { left: 55, top: 5, color: '#795548' },
    ],
    // Lessons follow the path from the bottom of the map to the top.
    landmarkMap: {
      image: '/assets/tinified/chiang-mai-50.jpg',
      width: 941,
      height: 1672,
      spots: [
        { name: 'Karen Hilltribe Village', left: 48, top: 66.5, width: 39, height: 23, badgeLeft: 87.5, badgeTop: 82 },
        { name: 'Doi Suthep Viewpoint', left: 4, top: 50, width: 44, height: 21.5, badgeLeft: 48.5, badgeTop: 64.8 },
        { name: 'Chiang Mai Night Bazaar', left: 49.5, top: 43.5, width: 47, height: 18, badgeLeft: 88.5, badgeTop: 53.8 },
        { name: 'Tha Phae Gate', left: 9, top: 32.6, width: 40, height: 15.8, badgeLeft: 48, badgeTop: 42.6 },
        { name: 'Elephant Sanctuary', left: 58.5, top: 22, width: 35, height: 18.5, badgeLeft: 93, badgeTop: 33.6 },
        { name: 'Wat Phra That Doi Suthep', left: 10.5, top: 8.5, width: 37.5, height: 21, badgeLeft: 46.5, badgeTop: 22.2 },
      ],
    },
    lessons: [
      { id: 'color-mixing', number: 1, title: 'Color Mixing', activity: 'Color merge', icon: '🌷', description: 'Match each color word to its tile and grow a colorful garden.', status: 'done', href: '/zones/chiang-mai/lesson-1' },
      { id: 'food', number: 2, title: 'Food', activity: 'Food market', icon: '🛒', description: 'Read the order and put the right food into your basket.', status: 'done', href: '/zones/chiang-mai/lesson-2' },
      { id: 'clothing', number: 3, title: 'Clothing', activity: 'Dress-up', icon: '👕', description: 'Dress up your buddy with the clothes you are asked for.', status: 'done', href: '/zones/chiang-mai/lesson-3' },
      { id: 'descriptive-vocabulary', number: 4, title: 'Descriptive Vocabulary', activity: 'Memory', icon: '🃏', description: 'Flip the cards and find the opposites: hot and cold, high and low.', status: 'done', href: '/zones/chiang-mai/lesson-4' },
      { id: 'weather', number: 5, title: 'Weather', activity: 'Catch', icon: '🌦️', description: 'Move the basket and catch only the weather you are asked for.', status: 'done', href: '/zones/chiang-mai/lesson-5' },
      { id: 'days-months', number: 6, title: 'Days and Months', activity: 'Night Train', icon: '🚂', description: 'Put the days and months in order, and the train can leave.', status: 'done', href: '/zones/chiang-mai/lesson-6' },
    ],
  },
  {
    id: 'basic-grammar',
    slug: 'the-golden-baht-casino',
    order: 3,
    title: 'The Golden Baht Casino',
    icon: '🎰',
    description: 'Build a foundation in essential grammar.',
    mapPoints: [
      { left: 50, top: 82, color: '#2196F3' },
      { left: 22, top: 67, color: '#009688' },
      { left: 72, top: 53, color: '#15803D' },
      { left: 28, top: 38, color: '#B91C1C' },
      { left: 68, top: 23, color: '#1D3557' },
      { left: 55, top: 5, color: '#9C27B0' },
    ],
    // Lessons follow the path from the bottom of the map to the top.
    landmarkMap: {
      image: '/assets/tinified/Golden Baht Casino Island Map-30.jpg',
      width: 941,
      height: 1672,
      spots: [
        { name: 'Dice', left: 57.4, top: 75.7, width: 34, height: 11.7, badgeLeft: 86.6, badgeTop: 83.6 },
        { name: 'Baccarat', left: 8, top: 65.5, width: 40.9, height: 12, badgeLeft: 42.5, badgeTop: 73.4 },
        { name: 'Blackjack', left: 61.1, top: 50.2, width: 33.5, height: 11.7, badgeLeft: 90.9, badgeTop: 57.6 },
        { name: 'Roulette', left: 4.8, top: 42.2, width: 36.1, height: 12.3, badgeLeft: 35.6, badgeTop: 49.8 },
        { name: 'Poker', left: 58.4, top: 30.8, width: 33.5, height: 12, badgeLeft: 86.6, badgeTop: 38.8 },
        { name: 'Slot Machines', left: 11.7, top: 18.5, width: 33, height: 18.3, badgeLeft: 40.9, badgeTop: 31.6 },
      ],
    },
    lessons: [
      { id: 'i-and-you', number: 1, title: 'I / You / I am / You are', activity: 'Beach Talk', icon: '🙋', description: 'Two people talk on the beach: who is I, and who is you?', status: 'done', href: '/zones/the-golden-baht-casino/lesson-1' },
      { id: 'be-present', number: 2, title: 'Forms of be (is / am / are)', activity: 'Chip Table', icon: '🎰', description: 'Put the right chip on the table: I am, she is, they are.', status: 'done', href: '/zones/the-golden-baht-casino/lesson-2' },
      { id: 'have-has', number: 3, title: 'Have / Has', activity: 'Poker cards', icon: '🃏', description: 'Answer correctly to draw cards and build a winning poker hand.', status: 'done', href: '/zones/the-golden-baht-casino/lesson-3' },
      { id: 'there-is-there-are', number: 4, title: 'There Is / There Are', activity: 'Roulette', icon: '🎡', description: 'Answer correctly to earn spins on the roulette wheel.', status: 'done', href: '/zones/the-golden-baht-casino/lesson-4' },
      { id: 'demonstratives', number: 5, title: 'This / That / These / Those', activity: 'Slot machine', icon: '🎰', description: 'Answer correctly to spin the slot machine reels.', status: 'done', href: '/zones/the-golden-baht-casino/lesson-5' },
      { id: 'articles', number: 6, title: 'Articles (a / an / the)', activity: 'Article slots', icon: '🎰', description: 'Pick a / an / the to win spins on the article slots.', status: 'done', href: '/zones/the-golden-baht-casino/lesson-6' },
    ],
  },
  {
    id: 'building-sentences',
    slug: 'phuket',
    order: 4,
    title: 'Phuket',
    icon: '🏝️',
    description: 'Practice putting English sentences together.',
    mapPoints: [
      { left: 50, top: 82, color: '#795548' },
      { left: 22, top: 67, color: '#607D8B' },
      { left: 72, top: 53, color: '#9C27B0' },
      { left: 28, top: 38, color: '#009688' },
      { left: 68, top: 23, color: '#E91E63' },
      { left: 55, top: 5, color: '#3F51B5' },
    ],
    // Lessons follow the path from the bottom of the map to the top.
    landmarkMap: {
      image: '/assets/tinified/Phuket Thailand Travel Map-30.jpg',
      width: 941,
      height: 1672,
      spots: [
        { name: 'Kata Beach', left: 15.9, top: 76.6, width: 52.1, height: 12.9, badgeLeft: 55.5, badgeTop: 85 },
        { name: 'Karon Beach', left: 9, top: 61.6, width: 57.9, height: 12.6, badgeLeft: 53.7, badgeTop: 69.4 },
        { name: 'Patong', left: 6.4, top: 45.5, width: 50.5, height: 14.4, badgeLeft: 42.5, badgeTop: 55.3 },
        { name: 'Tiger Park', left: 57.4, top: 33.5, width: 34.5, height: 12.9, badgeLeft: 86.8, badgeTop: 42.2 },
        { name: 'Phuket Old Town', left: 11.7, top: 26, width: 39.3, height: 17, badgeLeft: 44.6, badgeTop: 37.1 },
        { name: 'Big Buddha', left: 21.8, top: 5.7, width: 26.6, height: 18.8, badgeLeft: 47, badgeTop: 20.3 },
      ],
    },
    lessons: [
      { id: 'pronouns', number: 1, title: 'Pronouns (me / my, you / your)', activity: 'Beach Picnic', icon: '🧺', description: 'A wave mixed up the picnic! Whose is it, and who gets it?', status: 'done', href: '/zones/phuket/lesson-1' },
      { id: 'place-prepositions', number: 2, title: 'Place Prepositions', activity: 'Cheeky Monkey', icon: '🐒', description: 'The monkey hid your things! Read the clues: in, on, under, next to, at.', status: 'done', href: '/zones/phuket/lesson-2' },
      { id: 'he-she-his-her', number: 3, title: 'He / She and His / Her', activity: 'Phuket Detective', icon: '🕵️', description: 'Two thieves! Read the clues about him and her, and catch them.', status: 'done', href: '/zones/phuket/lesson-3' },
      { id: 'family-members', number: 4, title: 'Family Members', activity: 'Family Tree', icon: '🌳', description: 'Build a family tree, then find who is who: grandmother, aunt, cousin.', status: 'done', href: '/zones/phuket/lesson-4' },
      { id: 'present-simple', number: 5, title: 'Present Simple', activity: 'Island Day', icon: '🏝️', description: 'Plan a day on the island: who swims, and who cooks?', status: 'done', href: '/zones/phuket/lesson-5' },
      { id: 'negative-sentences', number: 6, title: 'Negative Sentences', activity: 'Silly Parrot', icon: '🦜', description: 'The parrot is wrong! Fix it with not, don’t and doesn’t.', status: 'done', href: '/zones/phuket/lesson-6' },
    ],
  },
  {
    id: 'verbs-communication',
    slug: 'pattaya',
    order: 5,
    title: 'Pattaya',
    icon: '🌊',
    description: 'Talk about time, places, and what you did or will do.',
    mapPoints: [
      { left: 50, top: 82, color: '#173771' },
      { left: 22, top: 67, color: '#305B0F' },
      { left: 72, top: 53, color: '#FF9800' },
      { left: 28, top: 38, color: '#5E60CE' },
      { left: 68, top: 23, color: '#F06595' },
      { left: 55, top: 5, color: '#2EC4B6' },
      { left: 30, top: 2, color: '#E8A33D' },
    ],
    // No path on this picture: lessons go up its bands from the bottom. Seven of its eight
    // signs are used; Soi 6 (drawn as a bar street) is left out on purpose.
    landmarkMap: {
      image: '/assets/tinified/pattaya-city-map.jpg',
      width: 818,
      height: 1427,
      spots: [
        { name: 'Bong Koch 8', left: 24.4, top: 80.9, width: 48.9, height: 16.8, badgeLeft: 70.9, badgeTop: 81.6 },
        { name: 'Soi Chaiyapoon', left: 18.3, top: 68.3, width: 63.6, height: 12.3, badgeLeft: 72.7, badgeTop: 69 },
        { name: 'Soi Buakhao', left: 1.2, top: 56.1, width: 74.6, height: 11.6, badgeLeft: 38.1, badgeTop: 57.1 },
        { name: 'Myth Night', left: 0.6, top: 45.2, width: 39.7, height: 10.2, badgeLeft: 36.3, badgeTop: 48.2 },
        { name: 'Night Market', left: 45.2, top: 44.8, width: 52.6, height: 9.8, badgeLeft: 87.5, badgeTop: 48.2 },
        { name: 'Tree Town', left: 56.8, top: 28.4, width: 39.7, height: 14.7, badgeLeft: 91.7, badgeTop: 37.8 },
        { name: 'Beach Road', left: 2, top: 13, width: 45, height: 14.2, badgeLeft: 36.5, badgeTop: 23.2 },
      ],
    },
    lessons: [
      { id: 'telling-time', number: 1, title: 'Telling Time', activity: 'Clock Tower', icon: '🕰️', description: 'Turn the hands of the town clock to the right time and ring the bell.', status: 'done', href: '/zones/pattaya/lesson-1' },
      { id: 'be-past', number: 2, title: 'Forms of be (was / were)', activity: 'Maze quiz', icon: '🧭', description: 'Choose was / were to earn moves through a maze.', status: 'done', href: '/zones/pattaya/lesson-2' },
      { id: 'past-tense-verbs', number: 3, title: 'Past-Tense Verbs', activity: 'Naval battle', icon: '🚢', description: 'Answer past-tense questions to fire at enemy ships.', status: 'done', href: '/zones/pattaya/lesson-3' },
      { id: 'questions', number: 4, title: 'Questions (do / does / did)', activity: 'Sushi Questions', icon: '🍣', description: 'Read the answer, then build the question from sushi plates.', status: 'done', href: '/zones/pattaya/lesson-4' },
      { id: 'places-directions', number: 5, title: 'Places and Directions', activity: 'Find your way', icon: '🗺️', description: 'Follow directions around a Pattaya street map and find each place.', status: 'done', href: '/zones/pattaya/lesson-5' },
      { id: 'irregular-verbs', number: 6, title: 'Irregular Verbs', activity: 'Tank game', icon: '🪖', description: 'Answer correctly to reload, then fire to destroy tanks.', status: 'done', href: '/zones/pattaya/lesson-6' },
      { id: 'future-forms', number: 7, title: 'Future Forms (will / going to)', activity: 'Tuk-Tuk Ride', icon: '🛺', description: 'Read what happens and take the right road: will or going to.', status: 'done', href: '/zones/pattaya/lesson-7' },
    ],
  },
];

export function getCurriculumZone(
  zoneId: string,
): CurriculumZone | undefined {
  return curriculumZones.find((zone) => zone.id === zoneId);
}

export function getLessonByHref(href: string): CurriculumLesson | undefined {
  return curriculumZones.flatMap((zone) => zone.lessons).find((lesson) => lesson.href === href);
}

/** Lessons that have a game (blank "coming soon" lessons can't be played or completed). */
export function getPlayableLessons(zone: CurriculumZone): CurriculumLesson[] {
  return zone.lessons.filter((lesson) => lesson.href);
}

/**
 * The lesson that finishing the lesson at `href` leads to: the next playable lesson
 * in the same zone, skipping "coming soon" ones. Undefined for the zone's last game.
 */
export function getNextLesson(href: string): CurriculumLesson | undefined {
  const zone = curriculumZones.find((z) => z.lessons.some((lesson) => lesson.href === href));
  const current = zone?.lessons.find((lesson) => lesson.href === href);
  if (!zone || !current) return undefined;
  return getPlayableLessons(zone)
    .filter((lesson) => lesson.number > current.number)
    .sort((a, b) => a.number - b.number)[0];
}

/**
 * `unlocked_lessons` value the dev-only "Unlock All Lessons" button writes (Settings →
 * Developer Tools). A game mode at or above it opens every lesson; real play never gets
 * this high. "Reset All Progress" sets it back to 1, which locks the lessons again.
 */
export const DEV_UNLOCK_ALL = 99;

/** What the learner has done, as far as lesson locks are concerned (from GET /api/progress). */
export type LessonAccess = {
  /** Lessons the learner has finished. */
  completed: ReadonlySet<string>;
  /** Lessons the learner has opened (finished or not). */
  started: ReadonlySet<string>;
  /** Dev "Unlock All Lessons" is on. */
  unlockAll: boolean;
};

/** The playable lesson just before this one in its zone, skipping "coming soon" ones. */
export function getPreviousPlayableLesson(
  zone: CurriculumZone,
  lesson: CurriculumLesson,
): CurriculumLesson | undefined {
  return getPlayableLessons(zone)
    .filter((item) => item.number < lesson.number)
    .sort((a, b) => b.number - a.number)[0];
}

/**
 * Lesson locks: in every zone the first playable lesson is open, and finishing a lesson
 * opens the next playable one. A lesson the learner has already opened stays open (so
 * nobody loses a lesson they played before locks existed). "Coming soon" lessons count
 * as unlocked here; they show "coming soon" instead of a lock.
 */
export function isLessonUnlocked(zone: CurriculumZone, lesson: CurriculumLesson, access: LessonAccess): boolean {
  if (!lesson.href || access.unlockAll) return true;
  if (access.completed.has(lesson.id) || access.started.has(lesson.id)) return true;
  const previous = getPreviousPlayableLesson(zone, lesson);
  return !previous || access.completed.has(previous.id);
}

/** The zone a lesson URL belongs to, with the lesson (undefined for non-lesson URLs). */
export function findLessonByHref(href: string): { zone: CurriculumZone; lesson: CurriculumLesson } | undefined {
  for (const zone of curriculumZones) {
    const lesson = zone.lessons.find((item) => item.href === href);
    if (lesson) return { zone, lesson };
  }
  return undefined;
}

/** The stats key of the zone a lesson belongs to (undefined for an unknown lesson id). */
export function getProgressModeForLesson(lessonId: string): ProgressMode | undefined {
  const zone = curriculumZones.find((z) => z.lessons.some((lesson) => lesson.id === lessonId));
  return zone ? zoneProgressModes[zone.id] : undefined;
}

/** "2/4", or "4/4 🎉" when every playable lesson in the zone is completed. */
export function formatZoneCompletion(zone: CurriculumZone, completedIds: Iterable<string>): string {
  const done = new Set(completedIds);
  const playable = getPlayableLessons(zone);
  const completed = playable.filter((lesson) => done.has(lesson.id)).length;
  return `${completed}/${playable.length}${playable.length > 0 && completed === playable.length ? ' 🎉' : ''}`;
}

export function getZoneHref(zone: CurriculumZone): string {
  return `/zones/${zone.slug}`;
}

/** URL for any lesson, including blank ones that show the "coming soon" page. */
export function getLessonHref(zone: CurriculumZone, lesson: CurriculumLesson): string {
  return lesson.href ?? `${getZoneHref(zone)}/lesson-${lesson.number}`;
}

export function getZoneBySlug(slug: string): CurriculumZone | undefined {
  return curriculumZones.find((zone) => zone.slug === slug);
}

/** How many lessons the Starter zone has (shown as "unlocked N/6" in the stats footer). */
export const STARTER_LESSON_COUNT = getCurriculumZone('starter')?.lessons.length ?? 0;

/** How many lessons Chiang Mai has (its footer's "unlocked N/6" outside lesson pages). */
export const CHIANG_MAI_LESSON_COUNT = getCurriculumZone('everyday-vocabulary')?.lessons.length ?? 0;

/** How many lessons the Golden Baht Casino has. */
export const CASINO_LESSON_COUNT = getCurriculumZone('basic-grammar')?.lessons.length ?? 0;

/** How many lessons Phuket has. */
export const PHUKET_LESSON_COUNT = getCurriculumZone('building-sentences')?.lessons.length ?? 0;

/** How many lessons Pattaya has. */
export const PATTAYA_LESSON_COUNT = getCurriculumZone('verbs-communication')?.lessons.length ?? 0;
