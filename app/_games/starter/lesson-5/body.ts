// Body Builder: words, sentences and random rounds. Plain data (no React), so the
// server can import LEVELS to check saved progress.

export type PartId = 'eye' | 'ear' | 'nose' | 'mouth' | 'arm' | 'leg';

export type MonsterConfig = {
  eyes: number;
  ears: number;
  arms: number;
  legs: number;
  nose: boolean;
};

/** Colours of one monster. `shade` is used for the nose, feet and cheeks. */
export type MonsterLook = { skin: string; shade: string };

export const LOOKS: MonsterLook[] = [
  { skin: '#8fd3a1', shade: '#5fae78' },
  { skin: '#9cc7f2', shade: '#5f97cf' },
  { skin: '#f5b5c8', shade: '#d9829d' },
  { skin: '#c9b2f0', shade: '#9a7ad6' },
  { skin: '#ffd27a', shade: '#e0a43a' },
  { skin: '#ffab85', shade: '#e07a52' },
];

export const PART_INFO: Record<
  PartId,
  { singular: string; plural: string; thai: string }
> = {
  eye: { singular: 'eye', plural: 'eyes', thai: 'ตา' },
  ear: { singular: 'ear', plural: 'ears', thai: 'หู' },
  nose: { singular: 'nose', plural: 'noses', thai: 'จมูก' },
  mouth: { singular: 'mouth', plural: 'mouths', thai: 'ปาก' },
  arm: { singular: 'arm', plural: 'arms', thai: 'แขน' },
  leg: { singular: 'leg', plural: 'legs', thai: 'ขา' },
};

export const ALL_PARTS: PartId[] = ['eye', 'ear', 'nose', 'mouth', 'arm', 'leg'];

export const COUNT_PARTS = ['eye', 'ear', 'arm', 'leg'] as const;
export type CountPart = (typeof COUNT_PARTS)[number];

export const MAX_COUNT: Record<CountPart, number> = {
  eye: 3,
  ear: 2,
  arm: 4,
  leg: 4,
};

/** Counts a random monster can have (also the range a child can build). */
const COUNT_RANGE: Record<CountPart, [number, number]> = {
  eye: [1, 3],
  ear: [0, 2],
  arm: [1, 4],
  leg: [1, 4],
};

export const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four'];

export function countToConfigKey(part: CountPart): keyof MonsterConfig {
  return `${part}s` as keyof MonsterConfig;
}

export function partPhrase(part: PartId, qty: number): string {
  const info = PART_INFO[part];
  return `${NUMBER_WORDS[qty]} ${qty === 1 ? info.singular : info.plural}`;
}

export function configDescription(
  config: MonsterConfig,
  parts: readonly CountPart[],
): { en: string; th: string } {
  const phrases = parts.map((part) =>
    partPhrase(part, config[countToConfigKey(part)] as number),
  );
  const joined =
    phrases.length < 2
      ? phrases.join('')
      : `${phrases.slice(0, -1).join(', ')} and ${phrases[phrases.length - 1]}`;
  const thai = parts
    .map((part) => {
      const qty = config[countToConfigKey(part)] as number;
      return `${PART_INFO[part].thai} ${qty}`;
    })
    .join(' ');
  return { en: `This monster has ${joined}.`, th: `มอนสเตอร์มี ${thai}` };
}

export const ROUNDS_PER_LEVEL = 3;

export const LEVELS = [
  { title: 'Touch', titleTh: 'แตะ' },
  { title: 'Build', titleTh: 'สร้าง' },
  { title: 'Match', titleTh: 'จับคู่' },
] as const;

/** Touch: tap the parts in this order on one monster. */
export type TouchRound = { parts: PartId[]; config: MonsterConfig; look: MonsterLook };
/** Build: make a monster with these counts. */
export type BuildRound = { target: MonsterConfig; look: MonsterLook };
/** Match: pick the one monster that has the counts that are said. */
export type PickRound = {
  mentioned: CountPart[];
  options: MonsterConfig[];
  answer: number;
  look: MonsterLook;
};
export type Rounds = { touch: TouchRound[]; build: BuildRound[]; pick: PickRound[] };

const randomInt = (min: number, max: number): number =>
  min + Math.floor(Math.random() * (max - min + 1));

function shuffle<T>(items: readonly T[]): T[] {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

function randomConfig(): MonsterConfig {
  const config: MonsterConfig = { eyes: 0, ears: 0, arms: 0, legs: 0, nose: true };
  for (const part of COUNT_PARTS) {
    const [min, max] = COUNT_RANGE[part];
    (config[countToConfigKey(part)] as number) = randomInt(min, max);
  }
  return config;
}

const sameCounts = (a: MonsterConfig, b: MonsterConfig, parts: readonly CountPart[] = COUNT_PARTS) =>
  parts.every((part) => a[countToConfigKey(part)] === b[countToConfigKey(part)]);

/** A different colour for each round in a row. */
function looks(count: number): MonsterLook[] {
  const order = shuffle(LOOKS);
  return Array.from({ length: count }, (_, index) => order[index % order.length]);
}

function touchRounds(): TouchRound[] {
  const colours = looks(ROUNDS_PER_LEVEL);
  let previousFirst: PartId | null = null;
  return [3, 3, 4].map((length, index) => {
    let parts = shuffle(ALL_PARTS).slice(0, length);
    if (parts[0] === previousFirst) parts = [...parts.slice(1), parts[0]];
    previousFirst = parts[0];
    // Every part is there to touch: at least one eye, two ears, two arms and two legs.
    const config: MonsterConfig = {
      eyes: randomInt(1, 3),
      ears: 2,
      arms: randomInt(1, 2) * 2,
      legs: randomInt(2, 4),
      nose: true,
    };
    return { parts, config, look: colours[index] };
  });
}

function buildRounds(): BuildRound[] {
  const colours = looks(ROUNDS_PER_LEVEL);
  const targets: MonsterConfig[] = [];
  while (targets.length < ROUNDS_PER_LEVEL) {
    const target = randomConfig();
    if (!targets.some((other) => sameCounts(other, target))) targets.push(target);
  }
  return targets.map((target, index) => ({ target, look: colours[index] }));
}

function pickRound(mentionCount: number, look: MonsterLook): PickRound {
  const answer = randomConfig();
  const mentioned = shuffle(COUNT_PARTS).slice(0, mentionCount);
  // Each wrong monster differs from the answer in one part that is said, so exactly
  // one monster matches the sentence.
  const options: MonsterConfig[] = [answer];
  for (let attempt = 0; options.length < 3 && attempt < 50; attempt++) {
    const part = mentioned[Math.floor(Math.random() * mentioned.length)];
    const key = countToConfigKey(part);
    const [min, max] = COUNT_RANGE[part];
    const value = randomInt(min, max);
    if (value === answer[key]) continue;
    const option = { ...answer, [key]: value };
    if (!options.some((other) => sameCounts(other, option))) options.push(option);
  }
  const order = shuffle(options.map((_, index) => index));
  return {
    mentioned: COUNT_PARTS.filter((part) => mentioned.includes(part)),
    options: order.map((index) => options[index]),
    answer: order.indexOf(0),
    look,
  };
}

/** Fresh rounds for one play-through (call in the browser only: uses Math.random). */
export function makeRounds(): Rounds {
  const colours = looks(ROUNDS_PER_LEVEL);
  return {
    touch: touchRounds(),
    build: buildRounds(),
    pick: [2, 3, 3].map((count, index) => pickRound(count, colours[index])),
  };
}
