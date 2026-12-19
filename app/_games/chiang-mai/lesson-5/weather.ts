// English content for the Weather lesson: the weather words and their pictures.
// Also read by the Lesson Content page.

export const WEATHER_IDS = ['sunny', 'rainy', 'cloudy', 'windy', 'stormy', 'snowy'] as const;
export type WeatherId = (typeof WEATHER_IDS)[number];

export type Weather = {
  id: WeatherId;
  word: string;
  thai: string;
  /** The pictures that fall; the first is the one shown in the banner. */
  pictures: string[];
};

export const WEATHER: Record<WeatherId, Weather> = {
  sunny: { id: 'sunny', word: 'sunny', thai: 'แดดออก', pictures: ['☀️', '🌞'] },
  rainy: { id: 'rainy', word: 'rainy', thai: 'ฝนตก', pictures: ['🌧️', '☔'] },
  cloudy: { id: 'cloudy', word: 'cloudy', thai: 'มีเมฆมาก', pictures: ['☁️', '🌥️'] },
  windy: { id: 'windy', word: 'windy', thai: 'ลมแรง', pictures: ['🌬️', '🍃'] },
  stormy: { id: 'stormy', word: 'stormy', thai: 'มีพายุ', pictures: ['⛈️', '🌩️'] },
  snowy: { id: 'snowy', word: 'snowy', thai: 'หิมะตก', pictures: ['🌨️', '❄️', '☃️'] },
};

export type CatchLevel = {
  title: string;
  titleTh: string;
  /** The weather that falls in this level. */
  weather: WeatherId[];
  /** The banner: 'picture' shows word and picture, 'word' the word only, 'sentence' "It's rainy today!". */
  banner: 'picture' | 'word' | 'sentence';
  /** How long one picture takes to fall the whole way, in seconds. */
  fallSeconds: number;
  /** Time between two new pictures, in milliseconds. */
  spawnMs: number;
};

export const LEVELS: CatchLevel[] = [
  {
    title: 'Look & Catch',
    titleTh: 'ดูแล้วรับ',
    weather: ['sunny', 'rainy', 'cloudy'],
    banner: 'picture',
    fallSeconds: 6.5,
    spawnMs: 1300,
  },
  {
    title: 'Read & Catch',
    titleTh: 'อ่านแล้วรับ',
    weather: ['sunny', 'rainy', 'cloudy', 'windy'],
    banner: 'word',
    fallSeconds: 5.5,
    spawnMs: 1100,
  },
  {
    title: 'Weather Report',
    titleTh: 'พยากรณ์อากาศ',
    weather: ['sunny', 'rainy', 'cloudy', 'windy', 'stormy', 'snowy'],
    banner: 'sentence',
    fallSeconds: 4.8,
    spawnMs: 950,
  },
];

export const ROUNDS_PER_LEVEL = 3;
/** Right catches needed to clear a round. */
export const CATCHES_PER_ROUND = 5;

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/** The weather to catch in each round of a level: all different, in random order. */
export function makeTargets(levelIndex: number): WeatherId[] {
  return shuffle(LEVELS[levelIndex].weather).slice(0, ROUNDS_PER_LEVEL);
}

/**
 * What falls next. About two in five are the weather to catch, so there is always
 * something to catch, but never only that.
 */
export function nextFalling(levelIndex: number, target: WeatherId): { id: WeatherId; picture: string } {
  const others = LEVELS[levelIndex].weather.filter((id) => id !== target);
  const id = Math.random() < 0.4 ? target : others[Math.floor(Math.random() * others.length)];
  const pictures = WEATHER[id].pictures;
  return { id, picture: pictures[Math.floor(Math.random() * pictures.length)] };
}
