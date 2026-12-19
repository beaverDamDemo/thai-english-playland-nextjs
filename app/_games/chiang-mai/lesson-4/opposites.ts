// English content for the Descriptive Vocabulary lesson: pairs of opposite words, each
// with pictures. Also read by the Lesson Content page.

export type Concept = 'temperature' | 'height' | 'price' | 'exercise';

export type Picture = {
  emoji: string;
  /** What the picture is, for the screen reader ("hot soup"). */
  name: string;
  /** A price tag for the cheap and expensive cards. */
  price?: string;
};

export type Side = {
  word: string;
  thai: string;
  pictures: Picture[];
};

/** Each concept has two opposite sides; a card from one side pairs with any card from the other. */
export const OPPOSITES: Record<Concept, [Side, Side]> = {
  temperature: [
    {
      word: 'hot',
      thai: 'ร้อน',
      pictures: [
        { emoji: '🍲', name: 'hot soup' },
        { emoji: '☕', name: 'hot coffee' },
        { emoji: '🔥', name: 'hot fire' },
        { emoji: '☀️', name: 'hot sun' },
        { emoji: '🌋', name: 'hot volcano' },
        { emoji: '🍜', name: 'hot noodles' },
      ],
    },
    {
      word: 'cold',
      thai: 'เย็น',
      pictures: [
        { emoji: '🍦', name: 'cold ice cream' },
        { emoji: '🧊', name: 'cold ice' },
        { emoji: '⛄', name: 'cold snowman' },
        { emoji: '❄️', name: 'cold snow' },
        { emoji: '🐧', name: 'cold penguin' },
        { emoji: '🍧', name: 'cold shaved ice' },
      ],
    },
  ],
  height: [
    {
      word: 'high',
      thai: 'สูง',
      pictures: [
        { emoji: '✈️', name: 'a plane, high' },
        { emoji: '🪁', name: 'a kite, high' },
        { emoji: '🦅', name: 'a bird, high' },
        { emoji: '🎈', name: 'a balloon, high' },
        { emoji: '🚁', name: 'a helicopter, high' },
      ],
    },
    {
      word: 'low',
      thai: 'ต่ำ',
      pictures: [
        { emoji: '🐌', name: 'a snail, low' },
        { emoji: '🐢', name: 'a turtle, low' },
        { emoji: '🍄', name: 'a mushroom, low' },
        { emoji: '🐸', name: 'a frog, low' },
        { emoji: '🐁', name: 'a mouse, low' },
      ],
    },
  ],
  price: [
    {
      word: 'cheap',
      thai: 'ถูก',
      pictures: [
        { emoji: '🍬', name: 'cheap candy', price: '฿5' },
        { emoji: '✏️', name: 'a cheap pencil', price: '฿5' },
        { emoji: '🍌', name: 'cheap bananas', price: '฿10' },
        { emoji: '🧃', name: 'cheap juice', price: '฿15' },
        { emoji: '🍡', name: 'a cheap snack', price: '฿10' },
      ],
    },
    {
      word: 'expensive',
      thai: 'แพง',
      pictures: [
        { emoji: '💎', name: 'an expensive diamond', price: '฿99,000' },
        { emoji: '🚗', name: 'an expensive car', price: '฿900,000' },
        { emoji: '📱', name: 'an expensive phone', price: '฿30,000' },
        { emoji: '💍', name: 'an expensive ring', price: '฿50,000' },
        { emoji: '⌚', name: 'an expensive watch', price: '฿20,000' },
      ],
    },
  ],
  exercise: [
    {
      word: 'warm up',
      thai: 'วอร์มอัพ',
      pictures: [
        { emoji: '🤸', name: 'warm up: stretching' },
        { emoji: '🏃', name: 'warm up: a little run' },
        { emoji: '🙆', name: 'warm up: arms up' },
      ],
    },
    {
      word: 'cool down',
      thai: 'คูลดาวน์',
      pictures: [
        { emoji: '🧘', name: 'cool down: sitting still' },
        { emoji: '🚰', name: 'cool down: drinking water' },
        { emoji: '😮‍💨', name: 'cool down: a slow breath' },
      ],
    },
  ],
};

export type Card = {
  /** Unique on its board. */
  key: string;
  concept: Concept;
  side: 0 | 1;
  picture: Picture;
};

export type Board = { cards: Card[] };

export type MemoryLevel = {
  title: string;
  titleTh: string;
  concepts: Concept[];
  /** Pairs on each board of the level. */
  pairs: number[];
  /** How long all cards are shown face up before a board starts. */
  peekMs: number;
};

export const LEVELS: MemoryLevel[] = [
  { title: 'Hot & High', titleTh: 'ร้อนและสูง', concepts: ['temperature', 'height'], pairs: [3, 4], peekMs: 3000 },
  { title: 'Prices', titleTh: 'ราคา', concepts: ['price', 'temperature', 'height'], pairs: [4, 5], peekMs: 2500 },
  {
    title: 'All Opposites',
    titleTh: 'คำตรงข้ามทั้งหมด',
    concepts: ['exercise', 'price', 'temperature', 'height'],
    pairs: [5, 6],
    peekMs: 2000,
  },
];

export const BOARDS_PER_LEVEL = 2;

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

/**
 * One board: every concept of the level at least once (the newest one first), the rest
 * at random, and never the same picture twice.
 */
export function makeBoard(level: MemoryLevel, pairCount: number): Board {
  const concepts = [
    ...level.concepts,
    ...Array.from({ length: Math.max(0, pairCount - level.concepts.length) }, () =>
      shuffle(level.concepts)[0],
    ),
  ].slice(0, pairCount);

  const unused = new Map<string, Picture[]>();
  const take = (concept: Concept, side: 0 | 1): Picture => {
    const id = `${concept}-${side}`;
    if (!unused.has(id) || unused.get(id)!.length === 0) {
      unused.set(id, shuffle(OPPOSITES[concept][side].pictures));
    }
    return unused.get(id)!.pop()!;
  };

  const cards = concepts.flatMap((concept, index): Card[] => [
    { key: `${index}a`, concept, side: 0, picture: take(concept, 0) },
    { key: `${index}b`, concept, side: 1, picture: take(concept, 1) },
  ]);
  return { cards: shuffle(cards) };
}

/** Random boards for one level. Made in the browser, so every visit is different. */
export function makeBoards(levelIndex: number): Board[] {
  const level = LEVELS[levelIndex];
  return level.pairs.map((count) => makeBoard(level, count));
}

export function isPair(a: Card, b: Card): boolean {
  return a.concept === b.concept && a.side !== b.side;
}

export function wordOf(card: Card): Side {
  return OPPOSITES[card.concept][card.side];
}
