// Letter Crane: the 26 letters, the eight letter groups, and the rounds the crane game plays.
// Everything here is plain data and pure functions so the scene, the page and the Lesson
// Content page can share it.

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

/** Eight short visits: three new letters each, the last one five. */
export const GROUPS: string[][] = [
  ['A', 'B', 'C'],
  ['D', 'E', 'F'],
  ['G', 'H', 'I'],
  ['J', 'K', 'L'],
  ['M', 'N', 'O'],
  ['P', 'Q', 'R'],
  ['S', 'T', 'U'],
  ['V', 'W', 'X', 'Y', 'Z'],
];

/** "A–C" for the group tabs. */
export function groupRange(index: number): string {
  const letters = GROUPS[index];
  return `${letters[0]}–${letters[letters.length - 1]}`;
}

/** Every build has five pieces: one round per piece, about 90 seconds a build. */
export const PIECES_PER_BUILD = 5;

/** Stopwatch stars: at or under these times (ms) a build earns 3 or 2 stars, else 1. */
export const STAR_TIMES = [60_000, 90_000] as const;

export function starsFor(ms: number): 1 | 2 | 3 {
  return ms <= STAR_TIMES[0] ? 3 : ms <= STAR_TIMES[1] ? 2 : 1;
}

/**
 * The four kinds of round:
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
  /** Letter as written on the right piece (upper or lower case). */
  answer: string;
  card: Card;
  /** Letters on the pieces in the pile, the answer included, already shuffled. */
  blocks: string[];
  /** Spoken when the round starts and on the 🔊 button. */
  say: string[];
  /** Spoken after the right piece lands on the build. */
  praise: string[];
  /** Short text for screen readers: what the sign shows. */
  describe: string;
};

const PILE_SIZE = 4;

// Letters that look alike, the classic mix-ups for learners whose own script has no
// Latin letters. Used as the wrong pieces so a round is never won by luck alone.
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

export type Random = () => number;

export function shuffle<T>(items: T[], random: Random = Math.random): T[] {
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
 * The answer plus wrong pieces: first one or two look-alikes (or sound-alikes), then
 * other letters from the same group, then anything else, never repeating a letter.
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
  // At most two "tricky" pieces, so the pile is challenging but not mean.
  pick(tricky, 2, random).forEach(add);
  shuffle(group.map(sameCase), random).forEach(add);
  shuffle(ALPHABET.map(sameCase), random).forEach(add);
  return shuffle(blocks, random);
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

/**
 * The five rounds of one visit. Three-letter groups: find each letter, then big and
 * small, then first sound (even groups) or alphabet order (odd groups). The five-letter
 * group: find three, big and small for the fourth, sound or order for the fifth, so every
 * letter of the group comes up at least once.
 */
export function buildRounds(groupIndex: number, random: Random = Math.random): Round[] {
  const group = GROUPS[groupIndex];
  const letters = shuffle(group, random);
  const finds = letters.slice(0, 3);
  const rest = letters.slice(3);
  const caseLetter = rest[0] ?? pick(group, 1, random)[0];
  let lastLetter = rest[1] ?? pick(group.filter((letter) => letter !== caseLetter), 1, random)[0];
  let useSound = groupIndex % 2 === 0;
  // No common word starts with the X sound.
  if (lastLetter === 'X') useSound = false;
  if (useSound && lastLetter === 'X') lastLetter = group.find((letter) => letter !== 'X') ?? lastLetter;
  return [
    ...finds.map((letter) => findRound(letter, group, random)),
    caseRound(caseLetter, group, random),
    useSound ? soundRound(lastLetter, group, random) : orderRound(lastLetter, group, random),
  ];
}
