export const CLOTHING_KINDS = ['hat', 'shirt', 'pants', 'shoes'] as const;
export type ClothingKind = (typeof CLOTHING_KINDS)[number];

/** The same six colors the Starter Colors lesson teaches. */
export const CLOTHING_COLORS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple'] as const;
export type ClothingColor = (typeof CLOTHING_COLORS)[number];

export const KIND_THAI: Record<ClothingKind, string> = {
  hat: 'หมวก',
  shirt: 'เสื้อ',
  pants: 'กางเกง',
  shoes: 'รองเท้า',
};

export const COLOR_INFO: Record<ClothingColor, { thai: string; hex: string }> = {
  red: { thai: 'แดง', hex: '#e0443e' },
  blue: { thai: 'น้ำเงิน', hex: '#2f7fd1' },
  yellow: { thai: 'เหลือง', hex: '#f4c21f' },
  green: { thai: 'เขียว', hex: '#3fa457' },
  orange: { thai: 'ส้ม', hex: '#f08a24' },
  purple: { thai: 'ม่วง', hex: '#8a4fc4' },
};

export type ClothingTarget = { kind: ClothingKind; color: ClothingColor };

export function clothingId(kind: ClothingKind, color: ClothingColor): string {
  return `${kind}-${color}`;
}

export function parseClothingId(id: string): ClothingTarget {
  const [kind, color] = id.split('-');
  return { kind: kind as ClothingKind, color: color as ClothingColor };
}

export type SuitcaseItem = {
  id: string;
  name: string;
  thai: string;
  emoji: string;
};

export const SUITCASE_ITEMS: Record<string, SuitcaseItem> = {
  coat: { id: 'coat', name: 'coat', thai: 'เสื้อโค้ท', emoji: '🧥' },
  scarf: { id: 'scarf', name: 'scarf', thai: 'ผ้าพันคอ', emoji: '🧣' },
  gloves: { id: 'gloves', name: 'gloves', thai: 'ถุงมือ', emoji: '🧤' },
  socks: { id: 'socks', name: 'socks', thai: 'ถุงเท้า', emoji: '🧦' },
  swimsuit: { id: 'swimsuit', name: 'swimsuit', thai: 'ชุดว่ายน้ำ', emoji: '🩱' },
  sandals: { id: 'sandals', name: 'sandals', thai: 'รองเท้าแตะ', emoji: '🩴' },
  sunglasses: { id: 'sunglasses', name: 'sunglasses', thai: 'แว่นกันแดด', emoji: '🕶️' },
  shorts: { id: 'shorts', name: 'shorts', thai: 'กางเกงขาสั้น', emoji: '🩳' },
  sunhat: { id: 'sunhat', name: 'sun hat', thai: 'หมวกกันแดด', emoji: '👒' },
  umbrella: { id: 'umbrella', name: 'umbrella', thai: 'ร่ม', emoji: '☂️' },
  boots: { id: 'boots', name: 'boots', thai: 'รองเท้าบู๊ต', emoji: '🥾' },
};

/**
 * A trip to pack for. `fits` are the things that belong; three of them are asked for.
 * `wrong` are clearly wrong for the weather (things that fit two trips are never wrong).
 */
export type Trip = {
  id: 'cold' | 'beach' | 'rain';
  prompt: string;
  thai: string;
  fits: string[];
  wrong: string[];
};

export const TRIPS: Trip[] = [
  {
    id: 'cold',
    prompt: 'It is cold. Pack 3 things to keep warm.',
    thai: 'อากาศหนาว เก็บของ 3 อย่างให้อบอุ่น',
    fits: ['coat', 'scarf', 'gloves', 'socks', 'boots'],
    wrong: ['swimsuit', 'sandals', 'sunglasses', 'shorts', 'sunhat'],
  },
  {
    id: 'beach',
    prompt: 'It is hot and sunny. Pack 3 things for the beach.',
    thai: 'อากาศร้อนและแดดจัด เก็บของ 3 อย่างไปทะเล',
    fits: ['swimsuit', 'sandals', 'sunglasses', 'shorts', 'sunhat'],
    wrong: ['coat', 'scarf', 'gloves', 'socks', 'boots', 'umbrella'],
  },
  {
    id: 'rain',
    prompt: 'It is raining. Pack 3 things to stay dry.',
    thai: 'ฝนตก เก็บของ 3 อย่างให้ไม่เปียก',
    fits: ['umbrella', 'boots', 'coat'],
    wrong: ['swimsuit', 'sandals', 'sunglasses', 'shorts', 'sunhat'],
  },
];

export type DressRound = { type: 'dress'; targets: ClothingTarget[]; tray: string[] };
export type SuitcaseRound = { type: 'suitcase'; trip: Trip; correct: string[]; tray: string[] };
export type ClothesRound = DressRound | SuitcaseRound;

export type ClothesLevel = { title: string; titleTh: string };

export const LEVELS: ClothesLevel[] = [
  { title: 'Dress Up', titleTh: 'แต่งตัว' },
  { title: 'Mix-Up', titleTh: 'สีสลับกัน' },
  { title: 'Suitcase', titleTh: 'กระเป๋าเดินทาง' },
];

export const ROUNDS_PER_LEVEL = 3;

export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function otherColor(color: ClothingColor, avoid: ClothingColor[] = []): ClothingColor {
  const choices = CLOTHING_COLORS.filter((c) => c !== color && !avoid.includes(c));
  return shuffle(choices.length > 0 ? choices : CLOTHING_COLORS.filter((c) => c !== color))[0];
}

/** Clothes to wear, each a different kind, in head-to-toe order. */
function pickTargets(count: number): ClothingTarget[] {
  const kinds = shuffle(CLOTHING_KINDS).slice(0, count);
  return CLOTHING_KINDS.filter((kind) => kinds.includes(kind)).map((kind) => ({
    kind,
    color: shuffle(CLOTHING_COLORS)[0],
  }));
}

/** Level 1: 2, 3, then 4 clothes; next to each, the same thing in another color. */
function easyDressRound(roundIndex: number): DressRound {
  const targets = pickTargets(roundIndex + 2);
  const right = targets.map((t) => clothingId(t.kind, t.color));
  const wrong = targets.map((t) => clothingId(t.kind, otherColor(t.color)));
  return { type: 'dress', targets, tray: shuffle([...right, ...wrong]) };
}

/**
 * Level 2: 3, 4, 4 clothes in different colors. The wrong clothes swap the colors
 * around (the red hat and the blue shoes: a blue hat and red shoes on the rail), so
 * both the color and the thing have to be heard.
 */
function mixUpRound(roundIndex: number): DressRound {
  const count = roundIndex === 0 ? 3 : 4;
  const colors = shuffle(CLOTHING_COLORS).slice(0, count);
  const kinds = shuffle(CLOTHING_KINDS).slice(0, count);
  const targets = CLOTHING_KINDS.filter((kind) => kinds.includes(kind)).map((kind, index) => ({
    kind,
    color: colors[index],
  }));
  const right = targets.map((t) => clothingId(t.kind, t.color));
  // Each wrong piece takes the color of the next target along.
  const wrong = targets.map((t, index) =>
    clothingId(t.kind, targets[(index + 1) % targets.length].color),
  );
  return { type: 'dress', targets, tray: shuffle([...right, ...wrong]) };
}

/** Level 3: the three trips in random order; three things that fit and five that don't. */
function suitcaseRounds(): SuitcaseRound[] {
  return shuffle(TRIPS).map((trip) => {
    const correct = shuffle(trip.fits).slice(0, 3);
    const wrong = shuffle(trip.wrong).slice(0, 5);
    return { type: 'suitcase', trip, correct, tray: shuffle([...correct, ...wrong]) };
  });
}

/** Random rounds for one level. Made in the browser, so every visit is different. */
export function makeRounds(levelIndex: number): ClothesRound[] {
  if (levelIndex === 2) return suitcaseRounds();
  const make = levelIndex === 0 ? easyDressRound : mixUpRound;
  return Array.from({ length: ROUNDS_PER_LEVEL }, (_, roundIndex) => make(roundIndex));
}

function joinWords(words: string[], and: string): string {
  if (words.length < 2) return words.join('');
  return `${words.slice(0, -1).join(and === 'and' ? ', ' : ' ')} ${and}${and === 'and' ? ' ' : ''}${words[words.length - 1]}`;
}

/** What the child is asked to do, in English and Thai. */
export function roundInstruction(round: ClothesRound): { en: string; th: string } {
  if (round.type === 'suitcase') return { en: round.trip.prompt, th: round.trip.thai };
  const en = joinWords(round.targets.map((t) => `the ${t.color} ${t.kind}`), 'and');
  const th = joinWords(
    round.targets.map((t) => `${KIND_THAI[t.kind]}สี${COLOR_INFO[t.color].thai}`),
    'และ',
  );
  return { en: `Put on ${en}.`, th: `ใส่${th}` };
}

/** The ids the round wants, in the order the hint shows them. */
export function correctIds(round: ClothesRound): string[] {
  return round.type === 'dress'
    ? round.targets.map((t) => clothingId(t.kind, t.color))
    : round.correct;
}
