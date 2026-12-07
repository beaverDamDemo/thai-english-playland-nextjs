// Letter Crane: the 26 letters, the five buildings, and the rounds the crane game plays.
// Everything here is plain data and pure functions so the scene and the Lesson Content
// page can share it.

export type LetterInfo = {
  upper: string;
  lower: string;
  /** Key word that starts with the letter's usual sound. */
  word: string;
  emoji: string;
  /** Thai meaning of the key word. */
  th: string;
  /** Closest Thai sound for the letter, only where it really helps. */
  thSound?: string;
};

export const LETTERS: LetterInfo[] = [
  { upper: 'A', lower: 'a', word: 'apple', emoji: '🍎', th: 'แอปเปิล', thSound: 'แอ' },
  { upper: 'B', lower: 'b', word: 'banana', emoji: '🍌', th: 'กล้วย', thSound: 'บ' },
  { upper: 'C', lower: 'c', word: 'cat', emoji: '🐱', th: 'แมว', thSound: 'ค' },
  { upper: 'D', lower: 'd', word: 'dog', emoji: '🐶', th: 'หมา', thSound: 'ด' },
  { upper: 'E', lower: 'e', word: 'elephant', emoji: '🐘', th: 'ช้าง', thSound: 'เอะ' },
  { upper: 'F', lower: 'f', word: 'fish', emoji: '🐟', th: 'ปลา', thSound: 'ฟ' },
  { upper: 'G', lower: 'g', word: 'grapes', emoji: '🍇', th: 'องุ่น', thSound: 'ก' },
  { upper: 'H', lower: 'h', word: 'house', emoji: '🏠', th: 'บ้าน', thSound: 'ฮ' },
  { upper: 'I', lower: 'i', word: 'ice cream', emoji: '🍦', th: 'ไอศกรีม', thSound: 'ไอ' },
  { upper: 'J', lower: 'j', word: 'juice', emoji: '🧃', th: 'น้ำผลไม้', thSound: 'จ' },
  { upper: 'K', lower: 'k', word: 'key', emoji: '🔑', th: 'กุญแจ', thSound: 'ค' },
  { upper: 'L', lower: 'l', word: 'lion', emoji: '🦁', th: 'สิงโต', thSound: 'ล' },
  { upper: 'M', lower: 'm', word: 'monkey', emoji: '🐒', th: 'ลิง', thSound: 'ม' },
  { upper: 'N', lower: 'n', word: 'nose', emoji: '👃', th: 'จมูก', thSound: 'น' },
  { upper: 'O', lower: 'o', word: 'orange', emoji: '🍊', th: 'ส้ม', thSound: 'ออ' },
  { upper: 'P', lower: 'p', word: 'pig', emoji: '🐷', th: 'หมู', thSound: 'พ' },
  { upper: 'Q', lower: 'q', word: 'queen', emoji: '👸', th: 'ราชินี', thSound: 'คว' },
  { upper: 'R', lower: 'r', word: 'rabbit', emoji: '🐰', th: 'กระต่าย', thSound: 'ร' },
  { upper: 'S', lower: 's', word: 'sun', emoji: '☀️', th: 'ดวงอาทิตย์', thSound: 'ซ' },
  { upper: 'T', lower: 't', word: 'tiger', emoji: '🐯', th: 'เสือ', thSound: 'ท' },
  { upper: 'U', lower: 'u', word: 'umbrella', emoji: '☂️', th: 'ร่ม', thSound: 'อะ' },
  { upper: 'V', lower: 'v', word: 'van', emoji: '🚐', th: 'รถตู้' },
  { upper: 'W', lower: 'w', word: 'watermelon', emoji: '🍉', th: 'แตงโม', thSound: 'ว' },
  { upper: 'X', lower: 'x', word: 'x-ray', emoji: '🩻', th: 'เอกซเรย์' },
  { upper: 'Y', lower: 'y', word: 'yo-yo', emoji: '🪀', th: 'โยโย่', thSound: 'ย' },
  { upper: 'Z', lower: 'z', word: 'zebra', emoji: '🦓', th: 'ม้าลาย' },
];

const BY_UPPER = new Map(LETTERS.map((letter) => [letter.upper, letter]));

export function letterInfo(upper: string): LetterInfo {
  const info = BY_UPPER.get(upper.toUpperCase());
  if (!info) throw new Error(`Unknown letter: ${upper}`);
  return info;
}

/** Roof on top of each finished building, so the five buildings look different. */
export type RoofStyle = 'thai' | 'spire' | 'dome' | 'garden' | 'helipad';

export type BuildingInfo = {
  /** Letters this building teaches, in alphabet order. */
  letters: string[];
  roof: RoofStyle;
  /** Body color of the finished building. */
  color: number;
};

export const BUILDINGS: BuildingInfo[] = [
  { letters: ['A', 'B', 'C', 'D', 'E'], roof: 'thai', color: 0xe8794a },
  { letters: ['F', 'G', 'H', 'I', 'J'], roof: 'spire', color: 0x4a8fd9 },
  { letters: ['K', 'L', 'M', 'N', 'O'], roof: 'dome', color: 0x8f6ad1 },
  { letters: ['P', 'Q', 'R', 'S', 'T'], roof: 'garden', color: 0x2fa37a },
  { letters: ['U', 'V', 'W', 'X', 'Y', 'Z'], roof: 'helipad', color: 0xd9a21b },
];

/** "A–E" for the building tabs. */
export function buildingRange(index: number): string {
  const { letters } = BUILDINGS[index];
  return `${letters[0]}–${letters[letters.length - 1]}`;
}

/** Every building has the same number of blocks: six rows of three. */
export const BLOCKS_PER_BUILDING = 18;
export const BUILDING_COLUMNS = 3;

/**
 * The four stages, bottom of the building to the top:
 * 0 find the letter (B → B), 1 big and small (G → g),
 * 2 first sound (🐘 _lephant → e), 3 alphabet order (A B _ D → C).
 */
export type Stage = 0 | 1 | 2 | 3;

export type Card =
  | { kind: 'letter'; letter: string }
  | { kind: 'case'; letter: string }
  | { kind: 'sound'; emoji: string; rest: string }
  | { kind: 'order'; sequence: Array<string | null> };

export type Round = {
  stage: Stage;
  /** Letter as written on the right block (upper or lower case). */
  answer: string;
  card: Card;
  /** Letters on the blocks in the pile, the answer included, already shuffled. */
  blocks: string[];
  /** Spoken when the round starts and on the 🔊 button. */
  say: string[];
  /** Spoken after the right block lands on the building. */
  praise: string[];
  /** Short text for screen readers: what the sign shows. */
  describe: string;
};

const PILE_SIZE = 4;

// Letters that look alike, the classic mix-ups for learners whose own script has no
// Latin letters. Used as the wrong blocks so a round is never won by luck alone.
const LOOKALIKE_UPPER: Record<string, string[]> = {
  A: ['V', 'H'], B: ['P', 'R', 'D'], C: ['G', 'O'], D: ['B', 'O'], E: ['F'],
  F: ['E', 'P'], G: ['C', 'Q'], H: ['N', 'A'], I: ['L', 'J'], J: ['I', 'L'],
  K: ['X', 'R'], L: ['I', 'J'], M: ['N', 'W'], N: ['M', 'H'], O: ['Q', 'C'],
  P: ['R', 'B'], Q: ['O', 'G'], R: ['P', 'B'], S: ['Z'], T: ['F', 'I'],
  U: ['V', 'J'], V: ['U', 'Y'], W: ['M', 'V'], X: ['K', 'Y'], Y: ['V', 'X'], Z: ['S', 'N'],
};

const LOOKALIKE_LOWER: Record<string, string[]> = {
  a: ['o', 'e'], b: ['d', 'p'], c: ['e', 'o'], d: ['b', 'q'], e: ['a', 'c'],
  f: ['t', 'l'], g: ['q', 'p'], h: ['n', 'b'], i: ['l', 'j'], j: ['i', 'y'],
  k: ['h', 'x'], l: ['i', 't'], m: ['n', 'w'], n: ['m', 'u', 'h'], o: ['c', 'a'],
  p: ['q', 'b'], q: ['p', 'g'], r: ['n', 'v'], s: ['z', 'c'], t: ['f', 'l'],
  u: ['n', 'v'], v: ['w', 'u'], w: ['v', 'm'], x: ['k', 'z'], y: ['v', 'j'], z: ['s', 'x'],
};

// Letters whose sounds Thai learners often mix up (r/l, v/w, f/p, z/s, ...).
const SOUNDALIKE_LOWER: Record<string, string[]> = {
  a: ['e', 'u'], b: ['p', 'v'], c: ['k', 's'], d: ['t', 'b'], e: ['a', 'i'],
  f: ['p', 'v'], g: ['j', 'k'], h: ['k', 'f'], i: ['e', 'y'], j: ['g', 'y'],
  k: ['g', 'c'], l: ['r', 'n'], m: ['n', 'b'], n: ['m', 'l'], o: ['a', 'u'],
  p: ['b', 'f'], q: ['k', 'c'], r: ['l', 'w'], s: ['z', 'c'], t: ['d', 'p'],
  u: ['a', 'o'], v: ['w', 'b'], w: ['v', 'r'], y: ['j', 'i'], z: ['s', 'j'],
};

const ALPHABET = LETTERS.map((letter) => letter.upper);

type Random = () => number;

function shuffle<T>(items: T[], random: Random): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

function pick<T>(items: T[], count: number, random: Random): T[] {
  return shuffle(items, random).slice(0, count);
}

/**
 * The answer plus wrong blocks: first one or two look-alikes (or sound-alikes), then
 * other letters from the same building, then anything else, never repeating a letter.
 */
function pileFor(
  answer: string,
  tricky: string[],
  group: string[],
  random: Random,
  exclude: string[] = [],
): string[] {
  const blocks = [answer];
  const add = (letter: string) => {
    if (blocks.length < PILE_SIZE && !blocks.includes(letter) && !exclude.includes(letter)) {
      blocks.push(letter);
    }
  };
  const sameCase = (letter: string) =>
    answer === answer.toLowerCase() ? letter.toLowerCase() : letter.toUpperCase();
  // At most two "tricky" blocks, so the pile is challenging but not mean.
  pick(tricky, 2, random).forEach(add);
  shuffle(group.map(sameCase), random).forEach(add);
  shuffle(ALPHABET.map(sameCase), random).forEach(add);
  return shuffle(blocks, random);
}

function stageCounts(buildingIndex: number): Record<Stage, number> {
  const letterCount = BUILDINGS[buildingIndex].letters.length;
  // Find-the-letter visits every letter once; order fills up to 18 blocks.
  const counts: Record<Stage, number> = { 0: letterCount, 1: 4, 2: 4, 3: 0 };
  counts[3] = BLOCKS_PER_BUILDING - counts[0] - counts[1] - counts[2];
  return counts;
}

function findRound(upper: string, group: string[], random: Random): Round {
  return {
    stage: 0,
    answer: upper,
    card: { kind: 'letter', letter: upper },
    blocks: pileFor(upper, LOOKALIKE_UPPER[upper] ?? [], group, random),
    say: [upper],
    praise: [upper, letterInfo(upper).word],
    describe: `Letter ${upper}`,
  };
}

function caseRound(upper: string, group: string[], random: Random): Round {
  const lower = upper.toLowerCase();
  return {
    stage: 1,
    answer: lower,
    card: { kind: 'case', letter: upper },
    blocks: pileFor(lower, LOOKALIKE_LOWER[lower] ?? [], group, random),
    say: [upper, `small ${lower}`],
    praise: [`small ${lower}`, letterInfo(upper).word],
    describe: `Big ${upper}, find small ${lower}`,
  };
}

function soundRound(upper: string, group: string[], random: Random): Round {
  const info = letterInfo(upper);
  const lower = info.lower;
  return {
    stage: 2,
    answer: lower,
    card: { kind: 'sound', emoji: info.emoji, rest: info.word.slice(1) },
    blocks: pileFor(lower, SOUNDALIKE_LOWER[lower] ?? [], group, random),
    say: [info.word],
    praise: [info.word, upper],
    describe: `${info.word}: which letter does it start with?`,
  };
}

function orderRound(upper: string, group: string[], random: Random): Round {
  const position = ALPHABET.indexOf(upper);
  // Four letters in a row with one gap; the gap is never always in the same place.
  const gapChoices = [1, 2, 3, 0].filter((gap) => position - gap >= 0 && position - gap + 3 < ALPHABET.length);
  const preferred = gapChoices.filter((gap) => gap !== 0);
  const gap = pick(preferred.length ? preferred : gapChoices, 1, random)[0];
  const start = position - gap;
  const window = ALPHABET.slice(start, start + 4);
  const sequence = window.map((letter) => (letter === upper ? null : letter));
  // The letters just outside the window are the most tempting wrong answers.
  const neighbours = [ALPHABET[start - 1], ALPHABET[start + 4]].filter(
    (letter): letter is string => Boolean(letter),
  );
  const tricky = [...neighbours, ...(LOOKALIKE_UPPER[upper] ?? [])].filter(
    (letter) => !window.includes(letter),
  );
  const spoken = window.map((letter) => (letter === upper ? '...' : letter)).join(', ');
  return {
    stage: 3,
    answer: upper,
    card: { kind: 'order', sequence },
    // Letters the sign already shows never lie in the pile: matching shapes must not win.
    blocks: pileFor(upper, tricky, group, random, window),
    say: [spoken],
    praise: [window.join(', ')],
    describe: `Alphabet order: ${window.map((letter) => (letter === upper ? 'blank' : letter)).join(' ')}`,
  };
}

/** All 18 rounds of one building, stage by stage, in a fresh random order. */
export function buildRounds(buildingIndex: number, random: Random = Math.random): Round[] {
  const group = BUILDINGS[buildingIndex].letters;
  const counts = stageCounts(buildingIndex);
  // Stage 2 has no round for X: no common word starts with the X sound.
  const soundLetters = group.filter((letter) => letter !== 'X');
  return [
    ...shuffle(group, random).slice(0, counts[0]).map((letter) => findRound(letter, group, random)),
    ...pick(group, counts[1], random).map((letter) => caseRound(letter, group, random)),
    ...pick(soundLetters, counts[2], random).map((letter) => soundRound(letter, group, random)),
    ...pick(group, counts[3], random).map((letter) => orderRound(letter, group, random)),
  ];
}
