// English content for Beach Talk (Golden Baht Casino lesson 1, "I / You / I am / You are").
// Two people talk on the beach. "I" is always the one who speaks and "you" the one who
// listens, so the same fact is "I am hungry" from one side and "You are hungry" from the
// other. Also read by the Lesson Content page.

export type Fact = {
  /** What comes after am / are: "hungry", "a doctor". */
  word: string;
  /** Thai, ready to follow ฉัน / คุณ / ใคร ("หิว", "เป็นหมอ"). */
  th: string;
  emoji: string;
};

/** 0 = the person on the left, 1 = the person on the right. */
export type Side = 0 | 1;

export type Round = {
  fact: Fact;
  /** Who is talking. */
  speaker: Side;
  /** Who the sentence is about. */
  owner: Side;
  /** The same fact as the round before, now said by the other person. */
  flipped: boolean;
};

export type LevelKind = 'who' | 'say' | 'build';

export type Level = {
  kind: LevelKind;
  title: string;
  titleTh: string;
  facts: Fact[];
};

const fact = (word: string, th: string, emoji: string): Fact => ({ word, th, emoji });

const FEELINGS: Fact[] = [
  fact('hungry', 'หิว', '🍜'),
  fact('thirsty', 'หิวน้ำ', '🥤'),
  fact('happy', 'มีความสุข', '😄'),
  fact('sad', 'เศร้า', '😢'),
  fact('hot', 'ร้อน', '🥵'),
  fact('cold', 'หนาว', '🥶'),
  fact('sleepy', 'ง่วงนอน', '😴'),
  fact('angry', 'โกรธ', '😠'),
];

const MORE_FEELINGS: Fact[] = [
  fact('sick', 'ไม่สบาย', '🤒'),
  fact('late', 'มาสาย', '⏰'),
  fact('wet', 'เปียก', '💦'),
  fact('strong', 'แข็งแรง', '💪'),
  fact('lucky', 'โชคดี', '🍀'),
];

const JOBS: Fact[] = [
  fact('a doctor', 'เป็นหมอ', '🩺'),
  fact('a student', 'เป็นนักเรียน', '🎒'),
  fact('a singer', 'เป็นนักร้อง', '🎤'),
  fact('a diver', 'เป็นนักดำน้ำ', '🤿'),
  fact('a farmer', 'เป็นชาวนา', '🌾'),
  fact('a driver', 'เป็นคนขับรถ', '🚕'),
];

export const LEVELS: Level[] = [
  { kind: 'who', title: 'Who?', titleTh: 'ใคร', facts: FEELINGS },
  { kind: 'say', title: 'Say It', titleTh: 'พูดเลย', facts: [...FEELINGS, ...MORE_FEELINGS] },
  { kind: 'build', title: 'Build It', titleTh: 'สร้างประโยค', facts: [...MORE_FEELINGS, ...JOBS] },
];

export const ALL_FACTS: Fact[] = [...FEELINGS, ...MORE_FEELINGS, ...JOBS];

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const randomSide = (): Side => (Math.random() < 0.5 ? 0 : 1);
export const otherSide = (side: Side): Side => (side === 0 ? 1 : 0);

/**
 * Six random rounds: two facts said from both sides (one "I", one "you" each), plus one
 * single "I" and one single "you". So "I" and "you" always come up three times each.
 */
export function makeRounds(level: number): Round[] {
  const [first, second, third, fourth] = shuffle(LEVELS[level].facts);
  const pair = (item: Fact): Round[] => {
    const owner = randomSide();
    const speaker = randomSide();
    return [
      { fact: item, owner, speaker, flipped: false },
      { fact: item, owner, speaker: otherSide(speaker), flipped: true },
    ];
  };
  const single = (item: Fact, aboutSpeaker: boolean): Round[] => {
    const speaker = randomSide();
    return [{ fact: item, speaker, owner: aboutSpeaker ? speaker : otherSide(speaker), flipped: false }];
  };
  return shuffle([pair(first), pair(second), single(third, true), single(fourth, false)]).flat();
}

export type Starter = 'I am' | 'You are';
export const STARTERS: Starter[] = ['I am', 'You are'];

export function starterFor(round: Round): Starter {
  return round.speaker === round.owner ? 'I am' : 'You are';
}

/** The words of the sentence in order: ["You", "are", "a doctor"]. */
export function sentenceParts(round: Round): string[] {
  return [...starterFor(round).split(' '), round.fact.word];
}

export function fullSentence(round: Round): string {
  return `${sentenceParts(round).join(' ')}.`;
}

/** The short form people really say: "I'm hungry." */
export function shortSentence(round: Round): string {
  return `${starterFor(round) === 'I am' ? 'I’m' : 'You’re'} ${round.fact.word}.`;
}

export function thaiSentence(round: Round): string {
  return `${starterFor(round) === 'I am' ? 'ฉัน' : 'คุณ'}${round.fact.th}`;
}

/** The Thai word on its own ("หมอ", without เป็น). */
export function thaiWord(item: Fact): string {
  return item.th.replace(/^เป็น/, '');
}

/** The word tiles of Build It: I, You, am, are in any order, then the last word on its own row. */
export function makeTiles(round: Round): string[] {
  return [...shuffle(['I', 'You', 'am', 'are']), round.fact.word];
}
