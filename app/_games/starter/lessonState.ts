import { GROUPS } from './lesson-1/letters';
import { isBuildId } from './lesson-1/builds';
import { ANIMAL_LEVELS } from './lesson-4/animals';
import { LEVELS as BODY_LEVELS } from './lesson-5/body';
import { STAGE_COUNT as NUMBER_STAGES } from './lesson-6/rounds';
import { COLOR_LEVELS } from './lesson-2/pictures';
import { MARKET_LEVELS } from '../chiang-mai/lesson-2/market';
import { LEVELS as CLOTHES_LEVELS } from '../chiang-mai/lesson-3/clothes';
import { LEVELS as OPPOSITE_LEVELS } from '../chiang-mai/lesson-4/opposites';
import { LEVELS as WEATHER_LEVELS } from '../chiang-mai/lesson-5/weather';
import { LEVELS as FAMILY_LEVELS } from '../chiang-mai/lesson-6/family';
import { LEVELS as BE_PRESENT_LEVELS } from '../the-golden-baht-casino/lesson-1/be';
import { LEVELS as BEACH_TALK_LEVELS } from '../phuket/lesson-1/talk';
import { LEVELS as PICNIC_LEVELS } from '../phuket/lesson-2/picnic';
import { LEVELS as ISLAND_LEVELS } from '../phuket/lesson-5/routines';
import { LEVELS as DETECTIVE_LEVELS } from '../phuket/lesson-4/suspects';
import { LEVELS as MONKEY_LEVELS } from '../phuket/lesson-3/places';
import { LEVELS as PARROT_LEVELS } from '../phuket/lesson-6/negatives';

export const COLORS = [
  'red', 'blue', 'yellow', 'green', 'orange', 'purple',
  'pink', 'brown', 'black', 'white', 'gray',
] as const;
export type ColorName = (typeof COLORS)[number];
/** Thai name of each color (shown after a match in Color Merge Garden). */
export const COLOR_THAI: Record<ColorName, string> = {
  red: 'แดง', blue: 'น้ำเงิน', yellow: 'เหลือง', green: 'เขียว', orange: 'ส้ม',
  purple: 'ม่วง', pink: 'ชมพู', brown: 'น้ำตาล', black: 'ดำ', white: 'ขาว', gray: 'เทา',
};
export const MAX_GARDEN_LEVEL = 4;
// Level 1 is the four colors everybody knows. Levels 2-4 drop red (everybody knows it)
// and keep the earlier colors while adding new ones, so each color comes back in later levels.
const LEVEL_ONE_COLORS: ColorName[] = ['red', 'blue', 'yellow', 'green'];
const LATER_LEVEL_COLORS: ColorName[] = [
  'blue', 'yellow', 'green', 'orange', 'purple', 'gray',
  'pink', 'brown', 'black', 'white',
];

export type LessonStates = {
  'color-mixing': { level: number; matchedColors: ColorName[] };
  animals: { finishedLevels: boolean[] };
  /** Colors: one flag per level (Listen, Read, Think). */
  colors: { finishedLevels: boolean[] };
  /** Body Builder: one flag per level (Touch, Build, Match). */
  'body-parts': { finishedLevels: boolean[] };
  /** Number Magnets: one flag per object (house, rocket, robot, castle). */
  numbers: { finishedLevels: boolean[] };
  /** Food Market (Chiang Mai 2): one flag per level (Fruit, Veg & Drinks, Big Order). */
  food: { finishedLevels: boolean[] };
  /** Dress-Up Buddy (Chiang Mai 3): one flag per level (Dress Up, Mix-Up, Suitcase). */
  clothing: { finishedLevels: boolean[] };
  /** Opposites Memory (Chiang Mai 4): one flag per level (Hot & High, Prices, All Opposites). */
  'descriptive-vocabulary': { finishedLevels: boolean[] };
  /** Catch the Weather (Chiang Mai 5): one flag per level (Look, Read, Weather Report). */
  weather: { finishedLevels: boolean[] };
  /** Family Tree (Chiang Mai 6): one flag per level (My Home, Big Family, Who Is Who?). */
  'family-members': { finishedLevels: boolean[] };
  /** Chip Table (Casino 1): one flag per level (I · You · He, People & Things, Not & Questions). */
  'be-present': { finishedLevels: boolean[] };
  /** Beach Talk (Phuket 1): one flag per level (Who?, Say It, Build It). */
  'i-and-you': { finishedLevels: boolean[] };
  /** Beach Picnic (Phuket 2): one flag per level (My, your; Me, you; All four). */
  pronouns: { finishedLevels: boolean[] };
  /** Cheeky Monkey (Phuket 3): one flag per level (In, on, under; Next to; At). */
  'place-prepositions': { finishedLevels: boolean[] };
  /** Phuket Detective (Phuket 4): one flag per level (He, she; His, her; All four). */
  'he-she-his-her': { finishedLevels: boolean[] };
  /** Island Day (Phuket 5): one flag per level (Eat, eats; Go, goes; One or two?). */
  'present-simple': { finishedLevels: boolean[] };
  /** Silly Parrot (Phuket 6): one flag per level (Put NOT, Don't · Doesn't, Fix It). */
  'negative-sentences': { finishedLevels: boolean[] };
  /**
   * Letter Crane: one flag and one best time per letter group (A–C ... V–Z), plus the
   * builds collected so far. The old five-building shape is still accepted on load.
   */
  alphabet: AlphabetState | LegacyAlphabetState;
};
export type AlphabetState = {
  finishedGroups: boolean[];
  collected: string[];
  bestMs: Array<number | null>;
};
/** Saved by v0.1.41 (five tall buildings). */
export type LegacyAlphabetState = { finishedBuildings: boolean[] };
export type StatefulLessonId = keyof LessonStates;

export function activeColorsForLevel(level: number): ColorName[] {
  return level === 1 ? LEVEL_ONE_COLORS : LATER_LEVEL_COLORS.slice(0, 4 + (level - 1) * 2);
}

export function isStatefulLessonId(value: unknown): value is StatefulLessonId {
  return value === 'color-mixing' || value === 'animals' || value === 'alphabet' ||
    value === 'body-parts' || value === 'numbers' || value === 'colors' || value === 'food' ||
    value === 'clothing' || value === 'descriptive-vocabulary' || value === 'weather' ||
    value === 'family-members' || value === 'be-present' || value === 'i-and-you' ||
    value === 'negative-sentences' || value === 'place-prepositions' ||
    value === 'pronouns' || value === 'he-she-his-her' ||
    value === 'present-simple';
}

export function isValidLessonState<K extends StatefulLessonId>(
  lessonId: K,
  value: unknown,
): value is LessonStates[K] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const state = value as Record<string, unknown>;
  if (lessonId === 'alphabet') {
    if ('finishedBuildings' in state) {
      return Array.isArray(state.finishedBuildings) &&
        state.finishedBuildings.length === 5 &&
        state.finishedBuildings.every((flag: unknown) => typeof flag === 'boolean');
    }
    const { finishedGroups, collected, bestMs } = state;
    return Array.isArray(finishedGroups) &&
      finishedGroups.length === GROUPS.length &&
      finishedGroups.every((flag: unknown) => typeof flag === 'boolean') &&
      Array.isArray(collected) &&
      collected.every(isBuildId) &&
      new Set(collected).size === collected.length &&
      Array.isArray(bestMs) &&
      bestMs.length === GROUPS.length &&
      bestMs.every((ms: unknown) => ms === null ||
        (typeof ms === 'number' && Number.isFinite(ms) && ms > 0 && ms < 86_400_000));
  }
  if (lessonId === 'animals' || lessonId === 'body-parts' || lessonId === 'numbers' ||
      lessonId === 'colors' || lessonId === 'food' || lessonId === 'clothing' ||
      lessonId === 'descriptive-vocabulary' || lessonId === 'weather' ||
      lessonId === 'family-members' || lessonId === 'be-present' || lessonId === 'i-and-you' ||
      lessonId === 'negative-sentences' || lessonId === 'place-prepositions' ||
      lessonId === 'pronouns' || lessonId === 'he-she-his-her' ||
      lessonId === 'present-simple') {
    const levelCount =
      lessonId === 'animals' ? ANIMAL_LEVELS.length
        : lessonId === 'body-parts' ? BODY_LEVELS.length
          : lessonId === 'colors' ? COLOR_LEVELS.length
            : lessonId === 'food' ? MARKET_LEVELS.length
              : lessonId === 'clothing' ? CLOTHES_LEVELS.length
                : lessonId === 'descriptive-vocabulary' ? OPPOSITE_LEVELS.length
                  : lessonId === 'weather' ? WEATHER_LEVELS.length
                    : lessonId === 'family-members' ? FAMILY_LEVELS.length
                    : lessonId === 'be-present' ? BE_PRESENT_LEVELS.length
                    : lessonId === 'i-and-you' ? BEACH_TALK_LEVELS.length
                    : lessonId === 'negative-sentences' ? PARROT_LEVELS.length
                    : lessonId === 'place-prepositions' ? MONKEY_LEVELS.length
                    : lessonId === 'pronouns' ? PICNIC_LEVELS.length
                    : lessonId === 'he-she-his-her' ? DETECTIVE_LEVELS.length
                    : lessonId === 'present-simple' ? ISLAND_LEVELS.length
                    : NUMBER_STAGES;
    return Array.isArray(state.finishedLevels) &&
      state.finishedLevels.length === levelCount &&
      state.finishedLevels.every((flag: unknown) => typeof flag === 'boolean');
  }
  const { level, matchedColors } = state;
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 ||
      level > MAX_GARDEN_LEVEL || !Array.isArray(matchedColors)) return false;
  const activeColors = activeColorsForLevel(level);
  return matchedColors.every((color: unknown) =>
    typeof color === 'string' && activeColors.some((active) => active === color),
  ) && new Set(matchedColors).size === matchedColors.length;
}

export function isLessonStateComplete(lessonId: StatefulLessonId, state: LessonStates[StatefulLessonId]): boolean {
  if ('finishedLevels' in state) {
    return state.finishedLevels.every(Boolean);
  }
  if (lessonId === 'alphabet' && 'finishedBuildings' in state) return state.finishedBuildings.every(Boolean);
  if (lessonId === 'alphabet' && 'finishedGroups' in state) return state.finishedGroups.every(Boolean);
  if (lessonId === 'color-mixing' && 'matchedColors' in state) {
    return state.level === MAX_GARDEN_LEVEL &&
      state.matchedColors.length === activeColorsForLevel(state.level).length;
  }
  return false;
}
